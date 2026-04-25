import { Module } from '@nestjs/common';
import { HcmSimulatorService } from './hcm-simulator.service';
import { HcmConfig } from './hcm-config.entity';

@Module({
  providers: [HcmSimulatorService],
  exports: [HcmSimulatorService],
})
export class HcmSimulatorModule {}