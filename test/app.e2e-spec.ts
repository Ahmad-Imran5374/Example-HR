import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('TimeOffController (e2e)', () => {
  let app: INestApplication;
  let employeeId: string;
  let balanceId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Employee Module', () => {
    it('POST /employees - should create an employee', () => {
      return request(app.getHttpServer())
        .post('/employees')
        .send({
          name: 'Test Employee',
          employeeNumber: 'TEST' + Date.now(),
        })
        .expect(201)
        .then((res) => {
          expect(res.body.id).toBeDefined();
          expect(res.body.name).toBe('Test Employee');
          employeeId = res.body.id;
        });
    });

    it('GET /employees - should return array of employees', () => {
      return request(app.getHttpServer())
        .get('/employees')
        .expect(200)
        .then((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('GET /employees/:id - should return an employee', () => {
      return request(app.getHttpServer())
        .get(`/employees/${employeeId}`)
        .expect(200)
        .then((res) => {
          expect(res.body.id).toBe(employeeId);
        });
    });

    it('GET /employees/:id - should return 404 for non-existent employee', () => {
      return request(app.getHttpServer())
        .get('/employees/non-existent-id')
        .expect(404);
    });
  });

  describe('Balance Module', () => {
    it('POST /webhook/hcm/balance-update - should create balance', () => {
      return request(app.getHttpServer())
        .post('/webhook/hcm/balance-update')
        .send({
          employeeId: employeeId,
          locationId: 'DEFAULT',
          totalDays: 20,
          usedDays: 0,
          remainingDays: 20,
        })
        .expect(200)
        .then((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.balance.employeeId).toBe(employeeId);
          balanceId = res.body.balance.id;
        });
    });

    it('GET /balance/:employeeId/:locationId - should return balance', () => {
      return request(app.getHttpServer())
        .get(`/balance/${employeeId}/DEFAULT`)
        .expect(200)
        .then((res) => {
          expect(res.body.employeeId).toBe(employeeId);
          expect(res.body.totalDays).toBe(20);
        });
    });

    it('GET /balance/:employeeId/:locationId - should return 404 for non-existent balance', () => {
      return request(app.getHttpServer())
        .get('/balance/non-existent/DEFAULT')
        .expect(404);
    });
  });

  describe('TimeOff Module', () => {
    let timeOffRequestId: string;

    it('POST /time-off/request - should create a time-off request', () => {
      return request(app.getHttpServer())
        .post('/time-off/request')
        .send({
          employeeId: employeeId,
          locationId: 'DEFAULT',
          startDate: '2026-07-01',
          endDate: '2026-07-05',
          daysRequested: 5,
        })
        .expect(201)
        .then((res) => {
          expect(res.body.id).toBeDefined();
          expect(res.body.employeeId).toBe(employeeId);
          expect(res.body.daysRequested).toBe(5);
          expect(['PENDING', 'APPROVED', 'PENDING_REVIEW']).toContain(
            res.body.status,
          );
          timeOffRequestId = res.body.id;
        });
    });

    it('POST /time-off/request - should fail with past date', () => {
      return request(app.getHttpServer())
        .post('/time-off/request')
        .send({
          employeeId: employeeId,
          startDate: '2020-01-01',
          endDate: '2020-01-05',
          daysRequested: 5,
        })
        .expect(400);
    });

    it('POST /time-off/request - should fail when start > end date', () => {
      return request(app.getHttpServer())
        .post('/time-off/request')
        .send({
          employeeId: employeeId,
          startDate: '2026-08-10',
          endDate: '2026-08-05',
          daysRequested: 5,
        })
        .expect(400);
    });

    it('GET /time-off - should return all time-off requests', () => {
      return request(app.getHttpServer())
        .get('/time-off')
        .expect(200)
        .then((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('GET /time-off?employeeId= - should return filtered requests', () => {
      return request(app.getHttpServer())
        .get(`/time-off?employeeId=${employeeId}`)
        .expect(200)
        .then((res) => {
          expect(Array.isArray(res.body)).toBe(true);
        });
    });

    it('GET /time-off/:id - should return a time-off request', () => {
      return request(app.getHttpServer())
        .get(`/time-off/${timeOffRequestId}`)
        .expect(200)
        .then((res) => {
          expect(res.body.id).toBe(timeOffRequestId);
        });
    });

    it('GET /time-off/:id - should return 404 for non-existent request', () => {
      return request(app.getHttpServer())
        .get('/time-off/non-existent-id')
        .expect(404);
    });

    it('PATCH /time-off/:id/reject - should reject request', () => {
      return request(app.getHttpServer())
        .patch(`/time-off/${timeOffRequestId}/reject`)
        .send({ reason: 'Insufficient coverage' })
        .expect(200)
        .then((res) => {
          expect(res.body.status).toBe('REJECTED');
        });
    });
  });

  describe('Sync Module', () => {
    it('POST /sync/hcm/realtime - should perform realtime sync', () => {
      return request(app.getHttpServer())
        .post('/sync/hcm/realtime')
        .send({
          employeeId: employeeId,
          locationId: 'DEFAULT',
        })
        .expect(201)
        .then((res) => {
          expect(res.body).toHaveProperty('success');
        });
    });

    it('POST /sync/hcm/batch - should perform batch sync', () => {
      return request(app.getHttpServer())
        .post('/sync/hcm/batch')
        .send({
          employeeIds: [employeeId],
        })
        .expect(201)
        .then((res) => {
          expect(res.body).toHaveProperty('success');
          expect(res.body).toHaveProperty('updatedCount');
        });
    });
  });

  describe('Webhook Module', () => {
    it('POST /webhook/hcm/balance-update - should handle HCM update', () => {
      return request(app.getHttpServer())
        .post('/webhook/hcm/balance-update')
        .send({
          employeeId: employeeId,
          locationId: 'DEFAULT',
          totalDays: 25,
          usedDays: 5,
          remainingDays: 20,
        })
        .expect(200)
        .then((res) => {
          expect(res.body.success).toBe(true);
        });
    });
  });
});
