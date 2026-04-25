import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BalanceService } from './balance.service';

@ApiTags('balance')
@Controller('balance')
export class BalanceController {
  constructor(private readonly balanceService: BalanceService) {}

  @Get(':employeeId/:locationId')
  @ApiOperation({ summary: 'Get employee balance' })
  @ApiResponse({ status: 200, description: 'Balance found' })
  @ApiResponse({ status: 404, description: 'Balance not found' })
  async getBalance(
    @Param('employeeId') employeeId: string,
    @Param('locationId') locationId: string,
  ) {
    return this.balanceService.getBalance(employeeId, locationId);
  }

  @Post('sync/batch')
  @ApiOperation({ summary: 'Batch sync balances from HCM' })
  @ApiResponse({ status: 200, description: 'Batch sync completed' })
  async batchSync(
    @Body()
    balances: {
      employeeId: string;
      locationId: string;
      totalDays: number;
      usedDays: number;
      remainingDays: number;
    }[],
  ) {
    return this.balanceService.handleBatchSync(balances);
  }
}
