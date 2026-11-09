import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  IsNumber,
  IsOptional,
} from 'class-validator';

const MIN_GESTION = 2000;
const MAX_GESTION = 2100;

export class UpdateInvestmentRequestDto {
  @IsString()
  @MinLength(1)
  propertyId: string;

  @IsInt()
  @Min(MIN_GESTION)
  @Max(MAX_GESTION)
  gestion: number;

  @IsString()
  @MinLength(1)
  @MaxLength(255)
  description: string;

  /** % de la ganancia de kilos para el inversionista en una venta (0–100),
   * ver `Investment.investorSharePercent`. `null`/ausente = sin definir. */
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  investorSharePercent?: number | null;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  investorUserIds: string[];
}
