import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Balance } from './balance.entity';
import { TimeOffRequest, TimeOffRequestStatus } from '../time-off/time-off-request.entity';

@Injectable()
export class BalanceService {
  private readonly logger = new Logger(BalanceService.name);

  constructor(
    @InjectRepository(Balance)
    private readonly balanceRepository: Repository<Balance>,
    private readonly dataSource: DataSource,
  ) {}

  async findByEmployeeAndLocation(
    employeeId: string,
    locationId: string,
  ): Promise<Balance | null> {
    return this.balanceRepository.findOne({
      where: { employeeId, locationId },
    });
  }

  async getBalance(
    employeeId: string,
    locationId: string,
  ): Promise<Balance> {
    const balance = await this.findByEmployeeAndLocation(employeeId, locationId);
    if (!balance) {
      throw new NotFoundException(
        `Balance not found for employee ${employeeId} at location ${locationId}`,
      );
    }
    return balance;
  }

  async createOrUpdateBalance(
    employeeId: string,
    locationId: string,
    totalDays: number,
    usedDays: number,
    remainingDays: number,
  ): Promise<Balance> {
    let balance = await this.findByEmployeeAndLocation(employeeId, locationId);
    
    if (balance) {
      balance.totalDays = totalDays;
      balance.usedDays = usedDays;
      balance.remainingDays = remainingDays;
      balance.lastSyncedAt = new Date();
      balance.updatedAt = new Date();
    } else {
      balance = this.balanceRepository.create({
        employeeId,
        locationId,
        totalDays,
        usedDays,
        remainingDays,
        lastSyncedAt: new Date(),
      });
    }
    
    return this.balanceRepository.save(balance);
  }

  async reserveBalance(
    employeeId: string,
    locationId: string,
    daysToReserve: number,
  ): Promise<Balance> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const balance = await queryRunner.manager.findOne(Balance, {
        where: { employeeId, locationId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!balance) {
        throw new NotFoundException(
          `Balance not found for employee ${employeeId}`,
        );
      }

      if (balance.remainingDays < daysToReserve) {
        throw new Error('Insufficient balance');
      }

      balance.usedDays += daysToReserve;
      balance.remainingDays -= daysToReserve;
      balance.updatedAt = new Date();

      await queryRunner.manager.save(balance);
      await queryRunner.commitTransaction();

      return balance;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async releaseBalance(
    employeeId: string,
    locationId: string,
    daysToRelease: number,
  ): Promise<Balance> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const balance = await queryRunner.manager.findOne(Balance, {
        where: { employeeId, locationId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!balance) {
        throw new NotFoundException(
          `Balance not found for employee ${employeeId}`,
        );
      }

      balance.usedDays = Math.max(0, balance.usedDays - daysToRelease);
      balance.remainingDays = Math.min(
        balance.totalDays,
        balance.remainingDays + daysToRelease,
      );
      balance.updatedAt = new Date();

      await queryRunner.manager.save(balance);
      await queryRunner.commitTransaction();

      return balance;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async calculateUsedDaysForEmployee(
    employeeId: string,
    locationId: string,
  ): Promise<number> {
    const result = await this.dataSource
      .getRepository(TimeOffRequest)
      .createQueryBuilder('request')
      .select('SUM(request.daysRequested)', 'total')
      .where('request.employeeId = :employeeId', { employeeId })
      .andWhere('request.locationId = :locationId', { locationId })
      .andWhere('request.status IN (:...statuses)', {
        statuses: [TimeOffRequestStatus.APPROVED, TimeOffRequestStatus.PENDING],
      })
      .getRawOne();

    return parseInt(result?.total || '0', 10);
  }

  async handleBatchSync(
    balances: Array<{
      employeeId: string;
      locationId: string;
      totalDays: number;
      usedDays: number;
      remainingDays: number;
    }>,
  ): Promise<{ success: boolean; updatedCount: number; conflicts: number }> {
    let updatedCount = 0;
    let conflicts = 0;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      for (const balanceData of balances) {
        const existing = await queryRunner.manager.findOne(Balance, {
          where: {
            employeeId: balanceData.employeeId,
            locationId: balanceData.locationId,
          },
        });

        if (existing) {
          const localUsed = await this.calculateUsedDaysForEmployee(
            balanceData.employeeId,
            balanceData.locationId,
          );

          if (existing.totalDays !== balanceData.totalDays) {
            conflicts++;
          }

          existing.totalDays = balanceData.totalDays;
          existing.usedDays = localUsed;
          existing.remainingDays = balanceData.totalDays - localUsed;
          existing.lastSyncedAt = new Date();
          existing.updatedAt = new Date();

          await queryRunner.manager.save(existing);
          updatedCount++;
        } else {
          const newBalance = queryRunner.manager.create(Balance, {
            employeeId: balanceData.employeeId,
            locationId: balanceData.locationId,
            totalDays: balanceData.totalDays,
            usedDays: 0,
            remainingDays: balanceData.totalDays,
            lastSyncedAt: new Date(),
          });
          await queryRunner.manager.save(newBalance);
          updatedCount++;
        }
      }

      await queryRunner.commitTransaction();
      return { success: true, updatedCount, conflicts };
    } catch (error: any) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`Batch sync failed: ${error.message}`);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}