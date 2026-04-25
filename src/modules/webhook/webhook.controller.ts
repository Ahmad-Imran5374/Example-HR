import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BalanceService } from '../balance/balance.service';
import { BalanceUpdateWebhookDto } from './dto/balance-update-webhook.dto';

@ApiTags('webhook')
@Controller('webhook')
export class WebhookController {
  constructor(private readonly balanceService: BalanceService) {}

  @Post('hcm/balance-update')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Webhook for HCM balance updates' })
  @ApiResponse({ status: 200, description: 'Balance updated successfully' })
  async handleBalanceUpdate(@Body() dto: BalanceUpdateWebhookDto) {
    const balance = await this.balanceService.createOrUpdateBalance(
      dto.employeeId,
      dto.locationId || 'DEFAULT',
      dto.totalDays,
      dto.usedDays,
      dto.remainingDays,
    );
    return { success: true, balance };
  }
}
