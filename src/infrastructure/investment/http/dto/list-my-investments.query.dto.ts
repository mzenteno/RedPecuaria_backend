import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

import {
  INVESTMENT_STATUSES,
  type InvestmentStatus,
} from './investment-status.query';

export class ListMyInvestmentsQueryDto {
  /** Pestañas "Activas"/"Terminadas" de "Mis inversiones" (Kardex) — estado
   * del INVERSIONISTA, ver `investment-status.query.ts`. */
  @IsOptional()
  @IsIn(INVESTMENT_STATUSES)
  status?: InvestmentStatus;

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
}
