import { Module } from '@nestjs/common';
import { WebhookController } from './webhook.controller';
import { BalanceModule } from '../balance/balance.module';

@Module({
  imports: [BalanceModule],
  controllers: [WebhookController],
})
export class WebhookModule {}
