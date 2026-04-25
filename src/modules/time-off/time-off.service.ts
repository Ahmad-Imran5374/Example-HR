import {
  Injectable,
  NotFoundException,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import {
  TimeOffRequest,
  TimeOffRequestStatus,
} from './time-off-request.entity';
import { CreateTimeOffRequestDto } from './dto/create-time-off-request.dto';
import { BalanceService } from '../balance/balance.service';
import { HcmSimulatorService } from '../hcm/hcm-simulator.service';
import { SyncLogService } from '../sync-log/sync-log.service';
import { SyncType, SyncStatus } from '../sync-log/sync-log.entity';
import { Balance } from '../balance/balance.entity';

@Injectable()
export class TimeOffService {
  private readonly logger = new Logger(TimeOffService.name);

  constructor(
    @InjectRepository(TimeOffRequest)
    private readonly timeOffRequestRepository: Repository<TimeOffRequest>,
    private readonly balanceService: BalanceService,
    private readonly hcmService: HcmSimulatorService,
    private readonly syncLogService: SyncLogService,
    private readonly dataSource: DataSource,
  ) {}

  async create(createDto: CreateTimeOffRequestDto): Promise<TimeOffRequest> {
    const startDate = new Date(createDto.startDate);
    const endDate = new Date(createDto.endDate);

    if (startDate > endDate) {
      throw new HttpException(
        'Start date must be before end date',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (startDate < new Date()) {
      throw new HttpException(
        'Start date cannot be in the past',
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.validateNoOverlap(createDto.employeeId, startDate, endDate);

    let hcmValidated = false;
    let status = TimeOffRequestStatus.PENDING;

    try {
      const hcmResult = await this.hcmService.validateRequest({
        employeeId: createDto.employeeId,
        startDate: createDto.startDate,
        endDate: createDto.endDate,
        daysRequested: createDto.daysRequested,
      });

      if (hcmResult.valid) {
        hcmValidated = true;
        status = TimeOffRequestStatus.APPROVED;

        await this.balanceService.reserveBalance(
          createDto.employeeId,
          createDto.locationId || 'DEFAULT',
          createDto.daysRequested,
        );
      } else {
        status = TimeOffRequestStatus.PENDING_REVIEW;
      }

      await this.syncLogService.createLog({
        type: SyncType.REALTIME,
        status: hcmValidated ? SyncStatus.SUCCESS : SyncStatus.PARTIAL,
        payload: JSON.stringify(createDto),
        response: JSON.stringify(hcmResult),
      });
    } catch (error) {
      this.logger.warn(
        `HCM validation failed, using defensive fallback: ${error.message}`,
      );
      status = TimeOffRequestStatus.PENDING_REVIEW;

      await this.syncLogService.createLog({
        type: SyncType.REALTIME,
        status: SyncStatus.FAILED,
        payload: JSON.stringify(createDto),
        errorMessage: error.message,
      });
    }

    const request = this.timeOffRequestRepository.create({
      ...createDto,
      startDate,
      endDate,
      status,
    });

    const saved = await this.timeOffRequestRepository.save(request);

    this.logger.log(
      `Time-off request ${saved.id} created with status ${status}`,
    );

    return saved;
  }

  async findAll(employeeId?: string): Promise<TimeOffRequest[]> {
    const where = employeeId ? { employeeId } : {};
    return this.timeOffRequestRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<TimeOffRequest> {
    const request = await this.timeOffRequestRepository.findOne({
      where: { id },
    });
    if (!request) {
      throw new NotFoundException(`Time-off request ${id} not found`);
    }
    return request;
  }

  async approve(id: string): Promise<TimeOffRequest> {
    const request = await this.findOne(id);

    if (request.status !== TimeOffRequestStatus.PENDING) {
      throw new HttpException(
        `Request cannot be approved. Current status: ${request.status}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const balance = await queryRunner.manager.findOne(Balance, {
        where: {
          employeeId: request.employeeId,
          locationId: request.locationId || 'DEFAULT',
        },
      });

      if (!balance || balance.remainingDays < request.daysRequested) {
        throw new HttpException('Insufficient balance', HttpStatus.BAD_REQUEST);
      }

      request.status = TimeOffRequestStatus.APPROVED;
      request.updatedAt = new Date();

      await queryRunner.manager.save(request);
      await queryRunner.commitTransaction();

      return request;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async reject(id: string, reason?: string): Promise<TimeOffRequest> {
    const request = await this.findOne(id);

    if (request.status === TimeOffRequestStatus.APPROVED) {
      await this.balanceService.releaseBalance(
        request.employeeId,
        request.locationId || 'DEFAULT',
        request.daysRequested,
      );
    }

    request.status = TimeOffRequestStatus.REJECTED;
    request.reason = reason || null;
    request.updatedAt = new Date();

    return this.timeOffRequestRepository.save(request);
  }

  async cancel(id: string): Promise<TimeOffRequest> {
    const request = await this.findOne(id);

    if (request.status === TimeOffRequestStatus.APPROVED) {
      await this.balanceService.releaseBalance(
        request.employeeId,
        request.locationId || 'DEFAULT',
        request.daysRequested,
      );
    }

    request.status = TimeOffRequestStatus.REJECTED;
    request.reason = 'Cancelled by employee';
    request.updatedAt = new Date();

    return this.timeOffRequestRepository.save(request);
  }

  private async validateNoOverlap(
    employeeId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<void> {
    const overlapping = await this.timeOffRequestRepository
      .createQueryBuilder('request')
      .where('request.employeeId = :employeeId', { employeeId })
      .andWhere('request.status IN (:...statuses)', {
        statuses: [
          TimeOffRequestStatus.PENDING,
          TimeOffRequestStatus.APPROVED,
          TimeOffRequestStatus.PENDING_REVIEW,
        ],
      })
      .andWhere(
        '(request.startDate <= :endDate AND request.endDate >= :startDate)',
        { startDate, endDate },
      )
      .getCount();

    if (overlapping > 0) {
      throw new HttpException(
        'Overlapping time-off request already exists',
        HttpStatus.CONFLICT,
      );
    }
  }
}
