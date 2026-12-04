import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class StrategyLegDto {
  @IsEnum(['BUY', 'SELL'], { message: 'action must be BUY or SELL' })
  action!: 'BUY' | 'SELL';

  @IsEnum(['CE', 'PE'], { message: 'optionType must be CE or PE' })
  optionType!: 'CE' | 'PE';

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  strike!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  lots!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  premium!: number;
}

export class CreateStrategyDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsString()
  @MinLength(1)
  underlying!: string;

  @IsString()
  @MinLength(1)
  expiry!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  spotPrice!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  lotSize!: number;

  @IsOptional()
  @IsString()
  snapshotId?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Strategy must have at least 1 leg' })
  @ArrayMaxSize(4, { message: 'Strategy can have at most 4 legs' })
  @ValidateNested({ each: true })
  @Type(() => StrategyLegDto)
  legs!: StrategyLegDto[];
}
