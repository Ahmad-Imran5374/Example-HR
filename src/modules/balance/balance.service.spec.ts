import { Test, TestingModule } from '@nestjs/testing';
import { BalanceService } from './balance.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Balance } from './balance.entity';

describe('BalanceService', () => {
  let service: BalanceService;
  let mockBalanceRepository: any;
  let mockQueryRunner: any;

  beforeEach(async () => {
    mockQueryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        findOne: jest.fn(),
        save: jest.fn(),
        create: jest.fn(),
      },
    };

    mockBalanceRepository = {
      findOne: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BalanceService,
        {
          provide: getRepositoryToken(Balance),
          useValue: mockBalanceRepository,
        },
        {
          provide: DataSource,
          useValue: {
            getRepository: jest.fn(() => ({
              createQueryBuilder: jest.fn(() => ({
                select: jest.fn().mockReturnThis(),
                where: jest.fn().mockReturnThis(),
                andWhere: jest.fn().mockReturnThis(),
                getRawOne: jest.fn().mockResolvedValue({ total: '5' }),
              })),
            })),
            createQueryRunner: jest.fn(() => mockQueryRunner),
          },
        },
      ],
    }).compile();

    service = module.get<BalanceService>(BalanceService);
  });

  describe('findByEmployeeAndLocation', () => {
    it('should return balance for employee and location', async () => {
      const balance = { id: 'bal-001', employeeId: 'emp-001', totalDays: 20 };
      mockBalanceRepository.findOne.mockResolvedValue(balance);

      const result = await service.findByEmployeeAndLocation(
        'emp-001',
        'DEFAULT',
      );

      expect(result).toEqual(balance);
    });

    it('should return null when balance not found', async () => {
      mockBalanceRepository.findOne.mockResolvedValue(null);

      const result = await service.findByEmployeeAndLocation(
        'emp-001',
        'DEFAULT',
      );

      expect(result).toBeNull();
    });
  });

  describe('createOrUpdateBalance', () => {
    it('should create new balance when not exists', async () => {
      mockBalanceRepository.findOne.mockResolvedValue(null);
      mockBalanceRepository.create.mockReturnValue({
        employeeId: 'emp-001',
        locationId: 'DEFAULT',
        totalDays: 20,
        usedDays: 5,
        remainingDays: 15,
      });
      mockBalanceRepository.save.mockResolvedValue({
        id: 'bal-001',
        employeeId: 'emp-001',
        locationId: 'DEFAULT',
        totalDays: 20,
        usedDays: 5,
        remainingDays: 15,
      });

      const result = await service.createOrUpdateBalance(
        'emp-001',
        'DEFAULT',
        20,
        5,
        15,
      );

      expect(result.totalDays).toBe(20);
      expect(result.remainingDays).toBe(15);
    });

    it('should update existing balance', async () => {
      const existing = {
        id: 'bal-001',
        employeeId: 'emp-001',
        totalDays: 20,
        usedDays: 5,
        remainingDays: 15,
      };
      mockBalanceRepository.findOne.mockResolvedValue(existing);
      mockBalanceRepository.save.mockResolvedValue({
        ...existing,
        totalDays: 25,
        remainingDays: 20,
      });

      const result = await service.createOrUpdateBalance(
        'emp-001',
        'DEFAULT',
        25,
        5,
        20,
      );

      expect(result.totalDays).toBe(25);
      expect(result.remainingDays).toBe(20);
    });
  });

  describe('reserveBalance', () => {
    it('should reserve days from balance', async () => {
      const balance = {
        id: 'bal-001',
        employeeId: 'emp-001',
        remainingDays: 15,
        usedDays: 5,
        totalDays: 20,
      };
      mockQueryRunner.manager.findOne.mockResolvedValue(balance);
      mockQueryRunner.manager.save.mockResolvedValue({
        ...balance,
        remainingDays: 10,
        usedDays: 10,
      });

      const result = await service.reserveBalance('emp-001', 'DEFAULT', 5);

      expect(result.remainingDays).toBe(10);
      expect(result.usedDays).toBe(10);
    });

    it('should throw error when insufficient balance', async () => {
      const balance = {
        id: 'bal-001',
        employeeId: 'emp-001',
        remainingDays: 2,
        totalDays: 20,
      };
      mockQueryRunner.manager.findOne.mockResolvedValue(balance);

      await expect(
        service.reserveBalance('emp-001', 'DEFAULT', 5),
      ).rejects.toThrow('Insufficient balance');
    });
  });

  describe('releaseBalance', () => {
    it('should release days back to balance', async () => {
      const balance = {
        id: 'bal-001',
        employeeId: 'emp-001',
        remainingDays: 10,
        usedDays: 10,
        totalDays: 20,
      };
      mockQueryRunner.manager.findOne.mockResolvedValue(balance);
      mockQueryRunner.manager.save.mockResolvedValue({
        ...balance,
        remainingDays: 15,
        usedDays: 5,
      });

      const result = await service.releaseBalance('emp-001', 'DEFAULT', 5);

      expect(result.remainingDays).toBe(15);
      expect(result.usedDays).toBe(5);
    });
  });
});
