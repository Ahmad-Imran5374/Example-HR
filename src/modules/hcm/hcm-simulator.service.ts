import { Injectable, Logger } from '@nestjs/common';

interface ValidationRequest {
  employeeId: string;
  startDate: string;
  endDate: string;
  daysRequested: number;
}

interface HcmBalance {
  employeeId: string;
  locationId: string;
  totalDays: number;
  usedDays: number;
  remainingDays: number;
}

@Injectable()
export class HcmSimulatorService {
  private readonly logger = new Logger(HcmSimulatorService.name);
  private readonly balances: Map<string, HcmBalance> = new Map();
  private readonly failureRate = 0.1;
  private readonly delayMs = 100;

  constructor() {
    this.initializeMockData();
  }

  private initializeMockData() {
    const mockBalances: HcmBalance[] = [
      { employeeId: 'emp-001', locationId: 'DEFAULT', totalDays: 20, usedDays: 5, remainingDays: 15 },
      { employeeId: 'emp-002', locationId: 'DEFAULT', totalDays: 15, usedDays: 0, remainingDays: 15 },
      { employeeId: 'emp-003', locationId: 'DEFAULT', totalDays: 25, usedDays: 10, remainingDays: 15 },
    ];

    for (const balance of mockBalances) {
      this.balances.set(`${balance.employeeId}-${balance.locationId}`, balance);
    }
  }

  private shouldFail(): boolean {
    return Math.random() < this.failureRate;
  }

  private async simulateDelay(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, this.delayMs));
  }

  async getBalance(
    employeeId: string,
    locationId: string = 'DEFAULT',
  ): Promise<HcmBalance> {
    await this.simulateDelay();

    if (this.shouldFail()) {
      throw new Error('HCM service temporarily unavailable');
    }

    const key = `${employeeId}-${locationId}`;
    let balance = this.balances.get(key);

    if (!balance) {
      balance = {
        employeeId,
        locationId,
        totalDays: 20,
        usedDays: 0,
        remainingDays: 20,
      };
      this.balances.set(key, balance);
    }

    return { ...balance };
  }

  async validateRequest(
    request: ValidationRequest,
  ): Promise<{ valid: boolean; message?: string }> {
    await this.simulateDelay();

    if (this.shouldFail()) {
      throw new Error('HCM validation service unavailable');
    }

    const balance = await this.getBalance(request.employeeId, 'DEFAULT');

    if (balance.remainingDays >= request.daysRequested) {
      return { valid: true };
    }

    return {
      valid: false,
      message: `Insufficient balance. Available: ${balance.remainingDays}, Requested: ${request.daysRequested}`,
    };
  }

  async batchPush(
    balances: HcmBalance[],
  ): Promise<{ success: boolean; processed: number }> {
    await this.simulateDelay();

    if (this.shouldFail()) {
      throw new Error('HCM batch sync service unavailable');
    }

    for (const balance of balances) {
      const key = `${balance.employeeId}-${balance.locationId}`;
      this.balances.set(key, balance);
    }

    return { success: true, processed: balances.length };
  }

  async updateBalance(
    employeeId: string,
    locationId: string,
    totalDays: number,
    usedDays: number,
    remainingDays: number,
  ): Promise<HcmBalance> {
    const key = `${employeeId}-${locationId}`;
    const balance: HcmBalance = { employeeId, locationId, totalDays, usedDays, remainingDays };
    this.balances.set(key, balance);
    return balance;
  }
}