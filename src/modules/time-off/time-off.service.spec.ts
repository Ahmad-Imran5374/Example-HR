import { Test, TestingModule } from '@nestjs/testing';
import { TimeOffService } from './time-off.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  TimeOffRequest,
  TimeOffRequestStatus,
} from './time-off-request.entity';
import { BalanceService } from '../balance/balance.service';
import { HcmSimulatorService } from '../hcm/hcm-simulator.service';
import { SyncLogService } from '../sync-log/sync-log.service';
import { HttpException } from '@nestjs/common';

describe('TimeOffService', () => {
  let service: TimeOffService;
  let mockTimeOffRepository: any;
  let mockBalanceService: any;
  let mockHcmService: any;
  let mockSyncLogService: any;

  beforeEach(async () => {
    mockTimeOffRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(0),
      })),
    };

    mockBalanceService = {
      findByEmployeeAndLocation: jest.fn(),
      reserveBalance: jest.fn(),
      releaseBalance: jest.fn(),
    };

    mockHcmService = {
      validateRequest: jest.fn(),
    };

    mockSyncLogService = {
      createLog: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TimeOffService,
        {
          provide: getRepositoryToken(TimeOffRequest),
          useValue: mockTimeOffRepository,
        },
        {
          provide: BalanceService,
          useValue: mockBalanceService,
        },
        {
          provide: HcmSimulatorService,
          useValue: mockHcmService,
        },
        {
          provide: SyncLogService,
          useValue: mockSyncLogService,
        },
        {
          provide: DataSource,
          useValue: {
            createQueryRunner: jest.fn(() => ({
              connect: jest.fn(),
              startTransaction: jest.fn(),
              commitTransaction: jest.fn(),
              rollbackTransaction: jest.fn(),
              release: jest.fn(),
              manager: {
                findOne: jest.fn(),
                save: jest.fn(),
              },
            })),
          },
        },
      ],
    }).compile();

    service = module.get<TimeOffService>(TimeOffService);
  });

  describe('create', () => {
    const createDto = {
      employeeId: 'emp-001',
      locationId: 'DEFAULT',
      startDate: '2026-05-01',
      endDate: '2026-05-05',
      daysRequested: 5,
    };

    it('should create a time-off request with APPROVED status when HCM validates', async () => {
      mockHcmService.validateRequest.mockResolvedValue({ valid: true });
      mockBalanceService.reserveBalance.mockResolvedValue({});
      mockTimeOffRepository.create.mockReturnValue({
        ...createDto,
        status: TimeOffRequestStatus.APPROVED,
      });
      mockTimeOffRepository.save.mockResolvedValue({
        id: 'req-001',
        ...createDto,
        status: TimeOffRequestStatus.APPROVED,
      });

      const result = await service.create(createDto);

      expect(result.status).toBe(TimeOffRequestStatus.APPROVED);
      expect(mockBalanceService.reserveBalance).toHaveBeenCalledWith(
        'emp-001',
        'DEFAULT',
        5,
      );
    });

    it('should create a time-off request with PENDING_REVIEW status when HCM fails', async () => {
      mockHcmService.validateRequest.mockRejectedValue(
        new Error('HCM unavailable'),
      );
      mockTimeOffRepository.create.mockReturnValue({
        ...createDto,
        status: TimeOffRequestStatus.PENDING_REVIEW,
      });
      mockTimeOffRepository.save.mockResolvedValue({
        id: 'req-001',
        ...createDto,
        status: TimeOffRequestStatus.PENDING_REVIEW,
      });

      const result = await service.create(createDto);

      expect(result.status).toBe(TimeOffRequestStatus.PENDING_REVIEW);
      expect(mockSyncLogService.createLog).toHaveBeenCalled();
    });

    it('should throw error when start date is in the past', async () => {
      const pastDto = { ...createDto, startDate: '2020-01-01' };

      await expect(service.create(pastDto)).rejects.toThrow(HttpException);
    });

    it('should throw error when start date is after end date', async () => {
      const invalidDto = {
        ...createDto,
        startDate: '2026-05-10',
        endDate: '2026-05-05',
      };

      await expect(service.create(invalidDto)).rejects.toThrow(HttpException);
    });
  });

  describe('findOne', () => {
    it('should return a time-off request', async () => {
      const request = { id: 'req-001', employeeId: 'emp-001' };
      mockTimeOffRepository.findOne.mockResolvedValue(request);

      const result = await service.findOne('req-001');

      expect(result).toEqual(request);
    });

    it('should throw NotFoundException when request not found', async () => {
      mockTimeOffRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('nonexistent')).rejects.toThrow();
    });
  });

  describe('reject', () => {
    it('should reject an approved request and release balance', async () => {
      const request = {
        id: 'req-001',
        employeeId: 'emp-001',
        locationId: 'DEFAULT',
        daysRequested: 5,
        status: TimeOffRequestStatus.APPROVED,
      };
      mockTimeOffRepository.findOne.mockResolvedValue(request);
      mockBalanceService.releaseBalance.mockResolvedValue({});
      mockTimeOffRepository.save.mockResolvedValue({
        ...request,
        status: TimeOffRequestStatus.REJECTED,
      });

      const result = await service.reject('req-001', 'Insufficient coverage');

      expect(result.status).toBe(TimeOffRequestStatus.REJECTED);
      expect(mockBalanceService.releaseBalance).toHaveBeenCalledWith(
        'emp-001',
        'DEFAULT',
        5,
      );
    });
  });
});
