import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumber,
  Min,
} from 'class-validator';

export class BalanceUpdateWebhookDto {
  @IsString()
  @IsNotEmpty()
  employeeId: string;

  @IsString()
  @IsOptional()
  locationId?: string;

  @IsNumber()
  @Min(0)
  totalDays: number;

  @IsNumber()
  @Min(0)
  usedDays: number;

  @IsNumber()
  @Min(0)
  remainingDays: number;
}
