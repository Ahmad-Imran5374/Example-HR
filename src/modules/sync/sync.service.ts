import { Injectable, Logger } from '@nestjs/common';
import { HcmSimulatorService } from '../hcm/hcm-simulator.service';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(private readonly hcmService: HcmSimulatorService) {}

  async performRealtimeSync(
    employeeId: string,
    locationId: string,
  ): Promise<{
    success: boolean;
    balance?: {
      totalDays: number;
      usedDays: number;
      remainingDays: number;
    };
    error?: string;
  }> {
    try {
      this.logger.log(`Performing realtime sync for employee ${employeeId}`);
      const balance = await this.hcmService.getBalance(employeeId, locationId);
      return { success: true, balance };
    } catch (error) {
      this.logger.error(`Realtime sync failed: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  async performBatchSync(
    employeeIds: string[],
  ): Promise<{
    success: boolean;
    updatedCount: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let updatedCount = 0;

    for (const employeeId of employeeIds) {
      try {
        const result = await this.hcmService.getBalance(employeeId, 'DEFAULT');
        if (result) {
          updatedCount++;
        }
      } catch (error) {
        errors.push(`Employee ${employeeId}: ${error.message}`);
      }
    }

    return {
      success: errors.length === 0,
      updatedCount,
      errors,
    };
  }
}