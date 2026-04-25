import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmployeeModule } from './modules/employee/employee.module';
import { BalanceModule } from './modules/balance/balance.module';
import { TimeOffModule } from './modules/time-off/time-off.module';
import { SyncLogModule } from './modules/sync-log/sync-log.module';
import { HcmSimulatorModule } from './modules/hcm/hcm.module';
import { SyncModule } from './modules/sync/sync.module';
import { WebhookModule } from './modules/webhook/webhook.module';
import { Employee } from './modules/employee/employee.entity';
import { Balance } from './modules/balance/balance.entity';
import { TimeOffRequest } from './modules/time-off/time-off-request.entity';
import { SyncLog } from './modules/sync-log/sync-log.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'timeoff.db',
      entities: [Employee, Balance, TimeOffRequest, SyncLog],
      synchronize: true,
      logging: false,
    }),
    EmployeeModule,
    BalanceModule,
    TimeOffModule,
    SyncLogModule,
    HcmSimulatorModule,
    SyncModule,
    WebhookModule,
  ],
})
export class AppModule {}
