export interface KardexEntryPersistence {
  id: string | null;
  investmentId: string;
  /** `YYYY-MM-DD`, no `Date` — es una fecha de calendario que tipea el
   * usuario (un `<input type="date">`), no un instante con hora. Usar
   * `Date` acá arrastra el bug clásico de que una columna `date` de
   * Postgres se interprete como medianoche UTC y se muestre un día antes
   * en husos horarios negativos. */
  entryDate: string;
  /** Texto de la fila en la tabla del Kardex. */
  detail: string;
  /** Texto de la liquidación de compra/venta (título y columna "Detalle")
   * — 2026-12-08, separado del detalle del Kardex. Solo Ingreso y Venta;
   * en Baja va vacío. */
  liquidationDetail: string;
  /** Título de la liquidación de compra/venta (2026-12-28) — el PDF lo
   * antepone con "LIQUIDACIÓN DE". Separado del detalle (columna "Detalle"
   * de la tabla). Solo Ingreso y Venta; en Baja va vacío. */
  liquidationTitle: string;
  /** FK a `kardex_movement_types` (catálogo cerrado, ver
   * `domain/kardex/entities/movement-type.ts`) — nunca un string literal
   * acá, mismo criterio que `User.userTypeId`. */
  movementTypeId: string;
  /** Obligatorio en todo movimiento (ingreso/baja/venta) — validado contra
   * los inversionistas de la inversión, ver `assertKardexInvestor`. Puede
   * ser `null` solo en movimientos históricos creados antes de 2026-10-14. */
  investorUserId: string | null;
  /** En Ingreso/Venta, calculado (`kilos o total / cantidad`, ver
   * `KardexEntryDialog`). En Baja es un dato manual — y a diferencia de
   * Ingreso/Venta, en Baja SÍ afecta el saldo: `avgWeight × exitQuantity`
   * es lo que se resta de kilos (o de `total` en modo "dinero"), porque
   * Baja no tiene un campo de kilos propio. Ver `computeMovementDelta`. */
  avgWeight: number;
  /** Ingreso: carga cantidad y kilos. Baja: solo cantidad (`exitQuantity`)
   * como dato propio — los kilos que resta se derivan de `avgWeight`, no
   * de un campo acá. Venta: cantidad y kilos de salida. Ver
   * `computeMovementDelta` en `application/kardex` para el detalle exacto
   * por tipo. */
  entryQuantity: number;
  entryKilos: number;
  exitQuantity: number;
  exitKilos: number;
  /** Dato que tipea el usuario, solo en Ingreso y Venta (0 en Baja) — no se
   * deriva de nada. Se acumula en `Investment.total`, ver
   * `computeMovementDelta`. Desde 2026-10-25 es el TOTAL FINAL: subtotal
   * (kilos × `pricePerKilo` en modo "kilo", o el monto tipeado en modo
   * "dinero") + `commission` + `transport` + `otherExpenses` (+ 2 y 3). Lo calcula el
   * formulario; acá se guarda tal cual. */
  total: number;
  /** Bs. por kilo, en Ingreso/Venta (0 en Baja). En inversiones "por
   * dinero" es solo informativo: no hay kilos, no entra en `total`. */
  pricePerKilo: number;
  /** Desbaste en kg, en Ingreso y Venta de inversiones "por kilo" (0 en el
   * resto). Se descuenta de `entryKilos`/`exitKilos` (peso bruto) para el
   * peso neto, que es el que usan el subtotal y el saldo de kilos
   * (2026-11-09). */
  shrinkageKilos: number;
  /** Desbaste en % del peso bruto (2026-11-11) — lo que tipea el usuario;
   * `shrinkageKilos` es el resultado (peso bruto × % / 100), lo calcula el
   * formulario y se guarda igual que antes para el saldo y los PDFs. */
  shrinkagePercent: number;
  /** Solo Venta en modo "kilo", para la distribución de la liquidación de
   * venta (2026-11-09) — NO entran en `total` ni en el saldo:
   * `initialWeightPerHead` = peso con el que entró cada animal (kg, lo que
   * se le devuelve al inversionista); `distributionCommission`/`feedCost` =
   * comisión y alimento que se descuentan de lo que cobra el inversionista. */
  initialWeightPerHead: number;
  distributionCommission: number;
  feedCost: number;
  /** Comisión y alimento de la PROPIEDAD en la distribución de la
   * liquidación de venta (2026-12-29) — solo para la fila "Propiedad" del
   * PDF (opcional al generarlo); no cambian `total`, el saldo ni ningún
   * otro cálculo. Solo Venta; 0 en los demás. */
  propertyCommission: number;
  propertyFeedCost: number;
  /** Texto libre de las líneas "Transporte"/"Otros gastos" en la liquidación
   * de compra/venta (2026-11-10). Vacío = el PDF usa el texto fijo. */
  transportDescription: string;
  otherExpensesDescription: string;
  otherExpenses2Description: string;
  otherExpenses3Description: string;
  /** Comisión en % del subtotal (2026-11-11) — lo que tipea el usuario;
   * `commission` es el resultado en Bs. (subtotal × % / 100). */
  commissionPercent: number;
  /** Gastos de Ingreso/Venta, ya incluidos en `total` (0 en Baja). */
  commission: number;
  transport: number;
  otherExpenses: number;
  otherExpenses2: number;
  otherExpenses3: number;
  isDeleted: boolean;
  createdAt: Date;
}

export interface KardexEntryFields {
  entryDate: string;
  /** Texto de la fila en la tabla del Kardex. */
  detail: string;
  /** Texto de la liquidación de compra/venta (título y columna "Detalle")
   * — 2026-12-08, separado del detalle del Kardex. Solo Ingreso y Venta;
   * en Baja va vacío. */
  liquidationDetail: string;
  /** Título de la liquidación de compra/venta (2026-12-28) — el PDF lo
   * antepone con "LIQUIDACIÓN DE". Separado del detalle (columna "Detalle"
   * de la tabla). Solo Ingreso y Venta; en Baja va vacío. */
  liquidationTitle: string;
  movementTypeId: string;
  investorUserId: string | null;
  avgWeight: number;
  entryQuantity: number;
  entryKilos: number;
  exitQuantity: number;
  exitKilos: number;
  total: number;
  pricePerKilo: number;
  shrinkageKilos: number;
  shrinkagePercent: number;
  initialWeightPerHead: number;
  distributionCommission: number;
  feedCost: number;
  /** Comisión y alimento de la PROPIEDAD en la distribución de la
   * liquidación de venta (2026-12-29) — solo para la fila "Propiedad" del
   * PDF (opcional al generarlo); no cambian `total`, el saldo ni ningún
   * otro cálculo. Solo Venta; 0 en los demás. */
  propertyCommission: number;
  propertyFeedCost: number;
  transportDescription: string;
  otherExpensesDescription: string;
  otherExpenses2Description: string;
  otherExpenses3Description: string;
  commissionPercent: number;
  commission: number;
  transport: number;
  otherExpenses: number;
  otherExpenses2: number;
  otherExpenses3: number;
}

/**
 * Una fila del kardex de inventario de ganado de una `Investment` — ver la
 * planilla de referencia en docs/investment/investment.md. Es un log puro:
 * no guarda saldo corrido propio (`balanceQuantity`/`balanceKilos` viven en
 * `Investment`, ver ese archivo) — todos los campos acá son los que tipea
 * el usuario para ESE movimiento puntual, nada se deriva dentro de esta
 * entidad.
 */
export class KardexEntry {
  private constructor(
    private readonly _id: string | null,
    public readonly investmentId: string,
    private _fields: KardexEntryFields,
    private _isDeleted: boolean,
    public readonly createdAt: Date,
  ) {}

  static create(props: {
    investmentId: string;
    fields: KardexEntryFields;
  }): KardexEntry {
    return new KardexEntry(
      null,
      props.investmentId,
      props.fields,
      false,
      new Date(),
    );
  }

  static fromPersistence(
    props: KardexEntryPersistence & { id: string },
  ): KardexEntry {
    return new KardexEntry(
      props.id,
      props.investmentId,
      {
        entryDate: props.entryDate,
        detail: props.detail,
        liquidationDetail: props.liquidationDetail,
        liquidationTitle: props.liquidationTitle,
        movementTypeId: props.movementTypeId,
        investorUserId: props.investorUserId,
        avgWeight: props.avgWeight,
        entryQuantity: props.entryQuantity,
        entryKilos: props.entryKilos,
        exitQuantity: props.exitQuantity,
        exitKilos: props.exitKilos,
        total: props.total,
        pricePerKilo: props.pricePerKilo,
        shrinkageKilos: props.shrinkageKilos,
        shrinkagePercent: props.shrinkagePercent,
        initialWeightPerHead: props.initialWeightPerHead,
        distributionCommission: props.distributionCommission,
        feedCost: props.feedCost,
        propertyCommission: props.propertyCommission,
        propertyFeedCost: props.propertyFeedCost,
        transportDescription: props.transportDescription,
        otherExpensesDescription: props.otherExpensesDescription,
        otherExpenses2Description: props.otherExpenses2Description,
        otherExpenses3Description: props.otherExpenses3Description,
        commissionPercent: props.commissionPercent,
        commission: props.commission,
        transport: props.transport,
        otherExpenses: props.otherExpenses,
        otherExpenses2: props.otherExpenses2,
        otherExpenses3: props.otherExpenses3,
      },
      props.isDeleted,
      props.createdAt,
    );
  }

  get id(): string {
    if (this._id === null) {
      throw new Error('KardexEntry sin persistir no tiene id todavía');
    }
    return this._id;
  }

  get fields(): KardexEntryFields {
    return this._fields;
  }

  get isDeleted(): boolean {
    return this._isDeleted;
  }

  update(fields: KardexEntryFields): void {
    this._fields = fields;
  }

  deactivate(): void {
    this._isDeleted = true;
  }

  toPersistence(): KardexEntryPersistence {
    return {
      id: this._id,
      investmentId: this.investmentId,
      ...this._fields,
      isDeleted: this._isDeleted,
      createdAt: this.createdAt,
    };
  }
}
