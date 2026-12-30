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

export class ListInvestmentsByGestionQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1900)
  // Opcional desde 2026-12-02: sin periodo lista TODAS las inversiones de la
  // empresa (la pantalla de Inversiones entra solo con el filtro Estado).
  gestion?: number;

  @IsOptional()
  @IsString()
  @MinLength(1)
  propertyId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  investorUserId?: string;

  /** Coincidencia parcial en `description` (ver
   * `InvestmentRepositoryAdapter.findActiveByCompanyAndGestion`). */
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
