import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SyncService } from '../sync/sync.service';

@ApiTags('sync')
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('hcm/realtime')
  @ApiOperation({ summary: 'Trigger realtime HCM sync' })
  @ApiResponse({ status: 200, description: 'Realtime sync completed' })
  async realtimeSync(
    @Body() body: { employeeId: string; locationId?: string },
  ) {
    return this.syncService.performRealtimeSync(
      body.employeeId,
      body.locationId || 'DEFAULT',
    );
  }

  @Post('hcm/batch')
  @ApiOperation({ summary: 'Trigger batch HCM sync' })
  @ApiResponse({ status: 200, description: 'Batch sync completed' })
  async batchSync(@Body() body: { employeeIds: string[] }) {
    return this.syncService.performBatchSync(body.employeeIds);
  }
}
