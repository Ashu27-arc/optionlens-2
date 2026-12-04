import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsNumber, Min } from 'class-validator';

export class UploadOptionChainDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'spotPrice must be a valid number' })
  @Min(0.01, { message: 'spotPrice must be greater than 0' })
  spotPrice!: number;

  @Type(() => Number)
  @IsInt({ message: 'lotSize must be an integer' })
  @Min(1, { message: 'lotSize must be at least 1' })
  lotSize!: number;

  @IsDateString(
    {},
    { message: 'snapshotTime must be a valid ISO 8601 date string' },
  )
  snapshotTime!: string;
}
