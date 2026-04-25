import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class BatchSyncDto {
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @IsString()
  @IsOptional()
  locationId?: string;

  @IsNotEmpty()
  balances!: {
    employeeId: string;
    locationId: string;
    totalDays: number;
    usedDays: number;
    remainingDays: number;
  }[];
}

export class BalanceUpdateDto {
  @IsString()
  @IsNotEmpty()
  employeeId!: string;

  @IsString()
  @IsOptional()
  locationId?: string;

  @IsNotEmpty()
  totalDays!: number;

  @IsNotEmpty()
  usedDays!: number;

  @IsNotEmpty()
  remainingDays!: number;
}