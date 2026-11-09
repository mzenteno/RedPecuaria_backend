import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  INVESTMENT_STATUSES,
  type InvestmentStatus,
} from './investment-status.query';

export class ListInvestmentsByInvestorQueryDto {
  @IsString()
  @MinLength(1)
  investorUserId: string;

  /** Solo tiene sentido en `by-investor` — `mine` (Kardex) nunca lo manda,
   * ver `InvestmentController.listMine`. */
  @IsOptional()
  @IsString()
  @MinLength(1)
  propertyId?: string;

  /** Coincidencia parcial en `description` (ver
   * `InvestmentRepositoryAdapter.findByInvestor`). */
  @IsOptional()
  @IsString()
  @MaxLength(255)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  /** Combo "Estado" de la pantalla de Inversiones (estado de la inversión),
   * ver `investment-status.query.ts`. */
  @IsOptional()
  @IsIn(INVESTMENT_STATUSES)
  status?: InvestmentStatus;
}
