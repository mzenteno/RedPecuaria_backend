import {
  IsDateString,
  IsInt,
  IsNumber,
  IsString,
  Min,
  MinLength,
  MaxLength,
  Max,
} from 'class-validator';

export class UpdateKardexEntryRequestDto {
  @IsDateString()
  entryDate: string;

  @IsString()
  @MinLength(1)
  detail: string;

  /** Detalle de la liquidación de compra/venta (2026-12-08) — vacío en
   * Baja (no tiene liquidación). */
  @IsString()
  @MaxLength(255)
  liquidationDetail: string;

  /** Título de la liquidación de compra/venta (2026-12-28) — vacío en Baja. */
  @IsString()
  @MaxLength(255)
  liquidationTitle: string;

  /** Ver el comentario en `CreateKardexEntryRequestDto`. */
  @IsString()
  @MinLength(1)
  movementTypeId: string;

  /** Ver el comentario en `CreateKardexEntryRequestDto`. */
  @IsString()
  @MinLength(1)
  investorUserId: string;

  @IsNumber()
  @Min(0)
  avgWeight: number;

  @IsInt()
  @Min(0)
  entryQuantity: number;

  @IsNumber()
  @Min(0)
  entryKilos: number;

  @IsInt()
  @Min(0)
  exitQuantity: number;

  @IsNumber()
  @Min(0)
  exitKilos: number;

  /** Ver el comentario en `CreateKardexEntryRequestDto`. */
  @IsNumber()
  @Min(0)
  total: number;

  /** Bs. por kilo (Ingreso/Venta; 0 en Baja). Informativo en modo "dinero". */
  @IsNumber()
  @Min(0)
  pricePerKilo: number;

  /** Desbaste en kg (Ingreso/Venta en modo "kilo"; 0 en el resto) — ver
   * `KardexEntryFields.shrinkageKilos`. */
  @IsNumber()
  @Min(0)
  shrinkageKilos: number;

  /** Desbaste en % del peso bruto — `shrinkageKilos` ya viene calculado. */
  @IsNumber()
  @Min(0)
  @Max(100)
  shrinkagePercent: number;

  /** Distribución de la liquidación de venta (solo Venta en modo "kilo"; 0
   * en el resto) — ver `KardexEntryFields.initialWeightPerHead`. No entran
   * en `total`. */
  @IsNumber()
  @Min(0)
  initialWeightPerHead: number;

  @IsNumber()
  @Min(0)
  distributionCommission: number;

  @IsNumber()
  @Min(0)
  feedCost: number;

  /** Comisión y alimento de la propiedad (distribución de la venta,
   * 2026-12-29) — 0 si no es Venta. */
  @IsNumber()
  @Min(0)
  propertyCommission: number;

  @IsNumber()
  @Min(0)
  propertyFeedCost: number;

  /** Texto de las líneas de Transporte/Otros gastos en la liquidación —
   * puede venir vacío (el PDF usa el texto fijo). */
  @IsString()
  @MaxLength(255)
  transportDescription: string;

  @IsString()
  @MaxLength(255)
  otherExpensesDescription: string;

  @IsString()
  @MaxLength(255)
  otherExpenses2Description: string;

  @IsString()
  @MaxLength(255)
  otherExpenses3Description: string;

  /** Comisión en % del subtotal — `commission` ya viene calculada en Bs. */
  @IsNumber()
  @Min(0)
  @Max(100)
  commissionPercent: number;

  /** Gastos de Ingreso/Venta — ya vienen sumados en `total` (0 en Baja). */
  @IsNumber()
  @Min(0)
  commission: number;

  @IsNumber()
  @Min(0)
  transport: number;

  @IsNumber()
  @Min(0)
  otherExpenses: number;

  @IsNumber()
  @Min(0)
  otherExpenses2: number;

  @IsNumber()
  @Min(0)
  otherExpenses3: number;
}
