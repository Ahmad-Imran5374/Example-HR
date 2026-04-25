import { Test, TestingModule } from '@nestjs/testing';
import { HcmSimulatorService } from './hcm-simulator.service';

describe('HcmSimulatorService', () => {
  let service: HcmSimulatorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [HcmSimulatorService],
    }).compile();

    service = module.get<HcmSimulatorService>(HcmSimulatorService);
  });

  describe('getBalance', () => {
    it('should return balance for existing employee', async () => {
      let balance;
      for (let i = 0; i < 20; i++) {
        try {
          balance = await service.getBalance('emp-001', 'DEFAULT');
          break;
        } catch (e) {
          if (i === 19) throw e;
        }
      }

      expect(balance).toBeDefined();
      expect(balance.employeeId).toBe('emp-001');
      expect(balance.totalDays).toBeGreaterThanOrEqual(0);
    });

    it('should create balance for new employee', async () => {
      let balance;
      for (let i = 0; i < 20; i++) {
        try {
          balance = await service.getBalance(
            'new-emp-' + Date.now(),
            'DEFAULT',
          );
          break;
        } catch (e) {
          if (i === 19) throw e;
        }
      }

      expect(balance).toBeDefined();
      expect(balance.totalDays).toBe(20);
    });
  });

  describe('validateRequest', () => {
    it('should validate request with sufficient balance', async () => {
      let result;
      for (let i = 0; i < 20; i++) {
        try {
          result = await service.validateRequest({
            employeeId: 'emp-001',
            startDate: '2026-05-01',
            endDate: '2026-05-05',
            daysRequested: 5,
          });
          break;
        } catch (e) {
          if (i === 19) throw e;
        }
      }

      expect(result).toBeDefined();
      expect('valid' in result).toBe(true);
    });
  });

  describe('batchPush', () => {
    it('should process batch of balances', async () => {
      let result;
      for (let i = 0; i < 20; i++) {
        try {
          const balances = [
            {
              employeeId: 'batch-emp-' + Date.now() + i,
              locationId: 'DEFAULT',
              totalDays: 25,
              usedDays: 5,
              remainingDays: 20,
            },
          ];
          result = await service.batchPush(balances);
          break;
        } catch (e) {
          if (i === 19) throw e;
        }
      }

      expect(result.success).toBe(true);
      expect(result.processed).toBe(1);
    });
  });

  describe('updateBalance', () => {
    it('should update balance for employee', async () => {
      const result = await service.updateBalance(
        'update-emp-' + Date.now(),
        'DEFAULT',
        30,
        10,
        20,
      );

      expect(result.totalDays).toBe(30);
      expect(result.usedDays).toBe(10);
      expect(result.remainingDays).toBe(20);
    });
  });
});
