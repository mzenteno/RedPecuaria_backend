import { IsString, MinLength } from 'class-validator';

/** `GET /kardex-entries/pdf` — el Kardex es siempre de UN inversionista en
 * UNA inversión (mismo criterio que `GET /kardex-entries`). */
export class KardexPdfQueryDto {
  @IsString()
  @MinLength(1)
  investmentId: string;

  @IsString()
  @MinLength(1)
  investorUserId: string;
}
