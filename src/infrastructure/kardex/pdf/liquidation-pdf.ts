/*
 * PORTADO del frontend web (`frontend/src/lib/liquidation-pdf.ts`) para que el BACKEND
 * genere el mismo PDF para la app móvil (2026-11-30). El web sigue armando
 * el suyo en el navegador y no se tocó. Si cambia el diseño o un cálculo,
 * hay que cambiarlo en los DOS lados. Diferencias con el original, solo de
 * entrada/salida: devuelve el PDF como `Buffer` (en vez de `doc.save()`), y
 * el logo se lee con `loadCompanyLogo` de `./pdf-logo` (versión Node, sin
 * `await`: en Node no hace falta descargarlo).
 */
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { KardexEntryResponseDto as KardexEntry } from '../http/dto/kardex-entry.response.dto';
import {
  formatCountOrDash,
  formatDateOnly,
  formatNumber,
  formatNumberOrDash,
} from './pdf-format';
import { loadCompanyLogo } from './pdf-logo';

export type LiquidationKind = 'compra' | 'venta';

export interface LiquidationPdfParams {
  /** Ingreso → 'compra', Venta → 'venta' (Baja no tiene liquidación). */
  kind: LiquidationKind;
  /** El detalle completo del movimiento (`GET /kardex-entries/:id`) — el
   * listado no trae precio ni gastos. */
  entry: KardexEntry;
  investorName: string;
  propertyName: string;
  /** Ver `KardexPdfParams.companyLogoUrl`. */
  companyLogoUrl: string | null;
  /** `Investment.investorSharePercent` — % de la ganancia de kilos para el
   * inversionista en la distribución de la venta. `null` = sin definir (la
   * participación queda en blanco). */
  investorSharePercent: number | null;
  /** Inversión de tipo "dinero" (Capital, 2026-11-29). Solo cambia la
   * COMPRA: misma liquidación que la de kilo, sin las columnas de peso (Peso
   * tot, Desb, Peso net) y con el precio por cabeza (monto / cantidad). La
   * venta de capital tiene la misma tabla que la de kilo, pero la
   * distribución reparte Bs. (el valor inicial por cabeza es un costo en Bs.,
   * no un peso). */
  isCapital: boolean;
  /** Venta (2026-12-29): mostrar comisión, alimento y total de la propiedad
   * en la distribución — se elige al generar el PDF. */
  showPropertyData?: boolean;
}

const MARGIN_X = 40;
const LOGO_MAX_WIDTH = 140;
const LOGO_MAX_HEIGHT = 55;
const LOGO_Y = 20;
// El título va centrado al lado del logo: este ancho no lo pisa.
const TITLE_MAX_WIDTH = 440;
const TITLE_MIN_FONT_SIZE = 10;
const BLACK: [number, number, number] = [0, 0, 0];
const WHITE: [number, number, number] = [255, 255, 255];

/**
 * Liquidación de compra (Ingreso) o de venta (Venta) de UN movimiento del
 * Kardex — calca las planillas Excel que usaba el usuario (2026-10-26).
 *
 * - "Monto" = total − comisión − transporte − otros gastos: en modo "kilo" es
 *   kilos × precio por kilo, en modo "dinero" la Entrada/Salida en Bs.; así
 *   sirve igual para ambos modos y para movimientos previos a los gastos.
 * - "Total Bs." de la tabla = monto + comisión; "Líquido pagable" = total
 *   del movimiento (con transporte y otros gastos).
 * - "Desb. X%" = desbaste en kg ("-" si es 0); desde 2026-11-11 el usuario
 *   tipea el % y el encabezado lo muestra. Igual "Comisión X%". "Peso net" = peso tot − desbaste, y el
 *   peso promedio se calcula sobre el peso neto. Antes de existir el dato iba
 *   siempre "-" y
 *   "Peso net" = "Peso tot".
 * - La venta lleva al pie la distribución de kilos entre inversionista y
 *   propiedad SOLO como estructura vacía (a pedido del usuario, los datos se
 *   definen más adelante).
 */
export function buildLiquidationPdf(params: LiquidationPdfParams): Buffer {
  const { kind, entry, investorName, propertyName, companyLogoUrl } = params;
  const isCompra = kind === 'compra';

  const quantity = isCompra ? entry.entryQuantity : entry.exitQuantity;
  const kilos = isCompra ? entry.entryKilos : entry.exitKilos;
  const shrinkage = entry.shrinkageKilos;
  const netKilos = kilos - shrinkage;
  // Venta (kilo y capital) con la comisión abajo (2026-12-28): `commission` en 0 y la
  // comisión de la distribución (sobre la parte del inversionista) va dentro
  // de `total` (Haber del Kardex). En la página de la liquidación no se
  // muestra: se descuenta del monto y del líquido pagable, y aparece solo
  // en la distribución. Las ventas guardadas antes (con `commission` > 0)
  // siguen igual.
  const saleCommissionBelow = !isCompra && entry.commission === 0;
  const hiddenCommission = saleCommissionBelow
    ? entry.distributionCommission
    : 0;
  const payable = entry.total - hiddenCommission;
  const amount =
    entry.total -
    hiddenCommission -
    entry.commission -
    entry.transport -
    entry.otherExpenses -
    entry.otherExpenses2 -
    entry.otherExpenses3;
  const tableTotal = amount + entry.commission;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const rightX = pageWidth - MARGIN_X;
  const centerX = pageWidth / 2;

  const logo = companyLogoUrl ? loadCompanyLogo(companyLogoUrl) : null;
  if (logo) {
    const scale = Math.min(
      LOGO_MAX_WIDTH / logo.width,
      LOGO_MAX_HEIGHT / logo.height,
    );
    doc.addImage(
      logo.dataUrl,
      logo.format,
      MARGIN_X + 20,
      LOGO_Y,
      logo.width * scale,
      logo.height * scale,
    );
  }

  // Título subrayado + subtítulo. "LIQUIDACIÓN DE" fijo + el detalle del
  // movimiento (a pedido del usuario, 2026-11-14), ej. "LIQUIDACIÓN DE
  // COMPRA DE 5 VAQUITAS". Un detalle largo achica la letra hasta
  // `TITLE_MIN_FONT_SIZE`; si aun así no entra, se corta con "…".
  // Texto propio de la liquidación (2026-12-08); los movimientos sin él
  // usan el detalle del Kardex.
  const liquidationDetail = entry.liquidationDetail.trim() || entry.detail;
  // Título propio (2026-12-28); los movimientos sin él usan el detalle.
  const liquidationTitle = entry.liquidationTitle.trim() || liquidationDetail;
  const detail = liquidationTitle.trim().toUpperCase();
  let title = detail
    ? `LIQUIDACIÓN DE ${detail}`
    : isCompra
      ? 'LIQUIDACIÓN DE COMPRA'
      : 'LIQUIDACIÓN DE VENTA';
  doc.setTextColor(...BLACK);
  doc.setFont('helvetica', 'bold');
  let titleFontSize = 15;
  doc.setFontSize(titleFontSize);
  while (
    doc.getTextWidth(title) > TITLE_MAX_WIDTH &&
    titleFontSize > TITLE_MIN_FONT_SIZE
  ) {
    titleFontSize -= 0.5;
    doc.setFontSize(titleFontSize);
  }
  while (doc.getTextWidth(title) > TITLE_MAX_WIDTH && title.length > 1) {
    title = `${title.slice(0, -2).trimEnd()}…`;
  }
  doc.text(title, centerX, 72, { align: 'center' });
  const titleWidth = doc.getTextWidth(title);
  doc.setLineWidth(1);
  doc.line(centerX - titleWidth / 2, 75, centerX + titleWidth / 2, 75);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Liquidación en Bolivianos', centerX, 90, { align: 'center' });

  // Cliente (izquierda) / Propiedad (derecha).
  doc.setFontSize(10);
  doc.text('CLIENTE:', MARGIN_X, 116);
  doc.text(investorName, MARGIN_X + 60, 116);
  doc.text('PROPIEDAD:', rightX - 210, 116);
  doc.text(propertyName, rightX - 135, 116);

  const tableStyles = {
    theme: 'grid' as const,
    styles: {
      fontSize: 9,
      cellPadding: 3,
      textColor: BLACK,
      lineColor: BLACK,
      lineWidth: 0.8,
      valign: 'middle' as const,
    },
    headStyles: {
      fillColor: WHITE,
      textColor: BLACK,
      fontStyle: 'bold' as const,
      halign: 'center' as const,
    },
    footStyles: {
      fillColor: WHITE,
      textColor: BLACK,
      fontStyle: 'bold' as const,
    },
  };

  // La compra de capital usa la misma tabla que la compra por kilo
  // (2026-12-04): peso, desbaste, peso neto y precio por kilo.
  autoTable(doc, {
    ...tableStyles,
    startY: 128,
    margin: { left: MARGIN_X, right: MARGIN_X },
    // El % real de cada movimiento en el encabezado (2026-11-11).
    head: [
      [
        'FECHA',
        'DETALLE',
        'CANT',
        'PESO TOT',
        entry.shrinkagePercent > 0
          ? `DESB ${formatPercent(entry.shrinkagePercent)}`
          : 'DESB',
        'PESO NET',
        'PRECIO',
        'MONTO',
        entry.commissionPercent > 0
          ? `COMISIÓN ${formatPercent(entry.commissionPercent)}`
          : 'COMISIÓN',
        'TOTAL BS',
      ],
    ],
    body: [
      [
        formatDateOnly(entry.entryDate),
        liquidationDetail,
        formatCountOrDash(quantity),
        formatNumberOrDash(kilos),
        formatNumberOrDash(shrinkage),
        formatNumberOrDash(netKilos),
        formatNumberOrDash(entry.pricePerKilo),
        formatNumberOrDash(amount),
        formatNumberOrDash(entry.commission),
        formatNumberOrDash(tableTotal),
      ],
    ],
    foot: [
      [
        '',
        '',
        formatCountOrDash(quantity),
        '',
        '',
        formatNumberOrDash(netKilos),
        formatNumberOrDash(entry.pricePerKilo),
        formatNumberOrDash(amount),
        '',
        formatNumberOrDash(tableTotal),
      ],
    ],
    columnStyles: {
      0: { halign: 'center', cellWidth: 62 },
      1: { halign: 'left', cellWidth: 150 },
      2: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'center' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
      9: { halign: 'right' },
    },
    // "-" centrado (como la planilla). En la fila de totales, sin bordes en
    // las celdas vacías (Fecha/Detalle/Desb./Comisión).
    didParseCell: (data) => {
      if (data.section === 'body' && data.cell.raw === '-') {
        data.cell.styles.halign = 'center';
      }
      if (data.section === 'foot') {
        data.cell.styles.halign = data.column.index === 2 ? 'center' : 'right';
        if (data.cell.raw === '') {
          data.cell.styles.lineWidth = 0;
        }
      }
    },
  });

  let y =
    (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
      .finalY + 22;

  // Peso promedio por cabeza (solo si hay kilos — en modo "dinero" no).
  if (netKilos > 0 && quantity > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(
      `Peso promedio: ${formatNumberOrDash(netKilos / quantity)} Kg.`,
      centerX,
      y,
      { align: 'center' },
    );
    y += 24;
  }

  // Gastos que no van en la tabla (solo los que tengan monto).
  doc.setFontSize(10);
  const extraLines: [string, number][] = [
    // Texto que tipeó el usuario en el movimiento (2026-11-10); vacío =
    // texto fijo.
    [
      entry.transportDescription.trim() || 'Costo de transporte',
      entry.transport,
    ],
    [
      entry.otherExpensesDescription.trim() || 'Otros gastos',
      entry.otherExpenses,
    ],
    [
      entry.otherExpenses2Description.trim() || 'Otros gastos',
      entry.otherExpenses2,
    ],
    [
      entry.otherExpenses3Description.trim() || 'Otros gastos',
      entry.otherExpenses3,
    ],
  ];
  // El texto puede ser largo (hasta 255 caracteres): se parte en renglones
  // para no pisar el monto de la derecha.
  const labelMaxWidth = rightX - MARGIN_X - 140;
  for (const [label, value] of extraLines) {
    if (value === 0) continue;
    const labelLines = doc.splitTextToSize(label, labelMaxWidth) as string[];
    doc.text(labelLines, MARGIN_X, y);
    doc.text(`${formatNumberOrDash(value)}  Bs.`, rightX, y, {
      align: 'right',
    });
    y += 20 + (labelLines.length - 1) * 12;
  }

  // Líquido pagable — recuadro de borde grueso en la mitad derecha.
  y += 14;
  const boxX = centerX - 60;
  const boxHeight = 24;
  doc.setLineWidth(1.8);
  doc.rect(boxX, y, rightX - boxX, boxHeight);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  const boxTextY = y + boxHeight / 2 + 4.5;
  doc.text('LÍQUIDO PAGABLE', boxX + (rightX - boxX) * 0.35, boxTextY, {
    align: 'center',
  });
  doc.text(`${formatNumberOrDash(payable)}  Bs.`, rightX - 8, boxTextY, {
    align: 'right',
  });
  y += boxHeight;

  // Costo/ingreso por cabeza, debajo del recuadro.
  if (quantity > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(
      `${formatNumberOrDash(payable / quantity)} Bs.`,
      rightX - 8,
      y + 12,
      { align: 'right' },
    );
  }

  if (!isCompra && params.isCapital) {
    drawCapitalSaleDistribution(doc, y + 44, tableStyles, {
      quantity,
      saleAmount: amount,
      initialCostPerHead: entry.initialWeightPerHead,
      sharePercent: params.investorSharePercent,
      price: entry.pricePerKilo,
      distributionCommission: entry.distributionCommission,
      feedCost: entry.feedCost,
      property: params.showPropertyData
        ? {
            commission: entry.propertyCommission,
            feedCost: entry.propertyFeedCost,
          }
        : null,
    });
  } else if (!isCompra) {
    drawSaleDistribution(doc, y + 44, tableStyles, {
      quantity,
      netKilos,
      initialWeightPerHead: entry.initialWeightPerHead,
      sharePercent: params.investorSharePercent,
      price: entry.pricePerKilo,
      distributionCommission: entry.distributionCommission,
      feedCost: entry.feedCost,
      property: params.showPropertyData
        ? {
            commission: entry.propertyCommission,
            feedCost: entry.propertyFeedCost,
          }
        : null,
    });
  }

  return Buffer.from(doc.output('arraybuffer'));
}

interface SaleDistribution {
  quantity: number;
  /** Peso neto de la venta (kilos de salida − desbaste). */
  netKilos: number;
  /** Peso con el que entró cada animal — se tipea en la Venta. 0 = sin
   * cargar: la devolución/ganancia y el reparto quedan en blanco. */
  initialWeightPerHead: number;
  sharePercent: number | null;
  price: number;
  distributionCommission: number;
  feedCost: number;
  /** Comisión y alimento de la propiedad (2026-12-29); `null` = no mostrar
   * sus datos (la fila sale con "-" como antes). */
  property: { commission: number; feedCost: number } | null;
}

const SHADE: [number, number, number] = [217, 217, 217];

function formatPercent(value: number): string {
  return `${Number.isInteger(value) ? value : formatNumber(value)}%`;
}

/**
 * Pie de la liquidación de venta (2026-11-09) — reparto de la ganancia de
 * kilos entre inversionista y propiedad, calcado de la planilla Excel:
 *
 * - Peso neto de venta = kilos de salida − desbaste (unitario: ÷ cabezas).
 * - Devolución al inversionista = peso inicial por cabeza × cabezas.
 * - Ganancia en la propiedad = peso neto − devolución.
 * - Kg. ganados: ganancia × % del inversionista / × % de la propiedad.
 * - Tot Kg. del inversionista = devolución + sus kg. ganados.
 * - Tot. Bs. del inversionista = Tot Kg. × precio − comisión − alimento. La
 *   propiedad no cobra en Bs. (se queda con sus kilos): "-".
 *
 * Lo que falte (peso inicial o % de participación) queda en blanco.
 */
function drawSaleDistribution(
  doc: jsPDF,
  startY: number,
  tableStyles: Pick<
    Parameters<typeof autoTable>[1],
    'theme' | 'styles' | 'headStyles' | 'footStyles'
  >,
  data: SaleDistribution,
): void {
  const {
    quantity,
    netKilos,
    initialWeightPerHead,
    sharePercent,
    price,
    distributionCommission,
    feedCost,
  } = data;
  const perHead = (value: number) =>
    quantity > 0 ? formatNumberOrDash(value / quantity) : '';

  const hasInitialWeight = initialWeightPerHead > 0;
  const returnedKilos = initialWeightPerHead * quantity;
  const gainKilos = netKilos - returnedKilos;
  const canSplit = hasInitialWeight && sharePercent !== null;
  const investorGain = canSplit ? (gainKilos * sharePercent) / 100 : 0;
  const propertyGain = gainKilos - investorGain;
  const investorTotalKilos = returnedKilos + investorGain;
  const investorTotalBs =
    investorTotalKilos * price - distributionCommission - feedCost;

  const labelX = MARGIN_X;
  const totalX = 300;
  const unitX = 380;
  let y = startY;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Total', totalX, y, { align: 'right' });
  doc.text('Unitario', unitX, y, { align: 'right' });
  doc.setLineWidth(0.6);
  doc.line(totalX - doc.getTextWidth('Total'), y + 2, totalX, y + 2);
  doc.line(unitX - doc.getTextWidth('Unitario'), y + 2, unitX, y + 2);

  const rows: [string, string, string][] = [
    ['Peso neto de venta', formatNumberOrDash(netKilos), perHead(netKilos)],
    [
      'Devolución de kilos al inversionista',
      hasInitialWeight ? formatNumberOrDash(returnedKilos) : '',
      hasInitialWeight ? formatNumberOrDash(initialWeightPerHead) : '',
    ],
    [
      'Ganancia de kilos en la propiedad',
      hasInitialWeight ? formatNumberOrDash(gainKilos) : '',
      hasInitialWeight ? perHead(gainKilos) : '',
    ],
  ];
  for (const [label, total, unit] of rows) {
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.text(label, labelX, y);
    doc.text(unit, unitX, y, { align: 'right' });
    doc.text('Kg.', unitX + 6, y);
    doc.setFont('helvetica', 'bold');
    doc.text(total, totalX, y, { align: 'right' });
  }
  doc.setFont('helvetica', 'normal');
  // Línea de resta entre "Devolución" y "Ganancia" — bajo las DOS columnas
  // (Total y Unitario), como la planilla.
  doc.line(totalX - 70, y - 11, unitX, y - 11);

  const dashOrBlank = (value: number) => formatNumberOrDash(value);
  autoTable(doc, {
    ...tableStyles,
    startY: y + 22,
    margin: { left: 300 },
    tableWidth: 470,
    head: [
      [
        '',
        'Particip.',
        'Kg. Ganad',
        'Tot Kg.',
        'Precio',
        'Comisión',
        'Alimento',
        'Tot. Bs.',
      ],
    ],
    body: [
      [
        'Inversionista',
        sharePercent !== null ? formatPercent(sharePercent) : '',
        canSplit ? formatNumberOrDash(investorGain) : '',
        canSplit ? formatNumberOrDash(investorTotalKilos) : '',
        dashOrBlank(price),
        dashOrBlank(distributionCommission),
        dashOrBlank(feedCost),
        canSplit ? formatNumberOrDash(investorTotalBs) : '',
      ],
      ['', '', '', '', '', '', '', ''],
      [
        'Propiedad',
        sharePercent !== null ? formatPercent(100 - sharePercent) : '',
        canSplit ? formatNumberOrDash(propertyGain) : '',
        '',
        dashOrBlank(price),
        // Datos de la propiedad (2026-12-29), solo si se eligió mostrarlos:
        // total = ganancia de la propiedad × precio − comisión − alimento.
        data.property ? formatNumberOrDash(data.property.commission) : '-',
        data.property ? formatNumberOrDash(data.property.feedCost) : '-',
        data.property && canSplit
          ? formatNumberOrDash(
              propertyGain * price -
                data.property.commission -
                data.property.feedCost,
            )
          : '-',
      ],
    ],
    headStyles: { ...tableStyles.headStyles, fontStyle: 'normal' },
    columnStyles: {
      0: { halign: 'left', cellWidth: 75 },
      1: { halign: 'left' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
    },
    didParseCell: (cell) => {
      // Fila del inversionista sombreada (como la planilla) y "-" centrado.
      if (cell.section === 'body' && cell.row.index === 0) {
        cell.cell.styles.fillColor = SHADE;
      }
      if (cell.section === 'body' && cell.cell.raw === '-') {
        cell.cell.styles.halign = 'center';
      }
    },
  });
}

type TableStyles = Pick<
  Parameters<typeof autoTable>[1],
  'theme' | 'styles' | 'headStyles' | 'footStyles'
>;

interface CapitalSaleDistribution {
  quantity: number;
  /** Ingreso bruto de venta = monto (peso neto × precio por kilo). */
  saleAmount: number;
  /** Costo inicial por cabeza en Bs. (`initialWeightPerHead` reusado en
   * capital). 0 = sin cargar: devolución, ganancia y reparto en blanco. */
  initialCostPerHead: number;
  sharePercent: number | null;
  price: number;
  distributionCommission: number;
  feedCost: number;
  /** Comisión y alimento de la propiedad (2026-12-29); `null` = no mostrar
   * sus datos (la fila sale con "-" como antes). */
  property: { commission: number; feedCost: number } | null;
}

/**
 * Pie de la liquidación de venta de CAPITAL (2026-11-29) — mismo esquema que
 * `drawSaleDistribution` (kilo), pero en Bs., calcado de la planilla:
 *
 * - Ingreso bruto de venta = monto de la venta (unitario: ÷ cabezas).
 * - Devolución de inversión = costo inicial por cabeza × cabezas.
 * - Ganancia bruta = ingreso bruto − devolución.
 * - Bs. ganados: ganancia × % del inversionista / × % de la propiedad.
 * - Tot Bs. del inversionista = devolución + sus Bs. ganados.
 * - Tot. Bs. (a cobrar) = Tot Bs. − comisión − alimento. La fila de la
 *   propiedad va igual que en kilo ("-").
 */
function drawCapitalSaleDistribution(
  doc: jsPDF,
  startY: number,
  tableStyles: TableStyles,
  data: CapitalSaleDistribution,
): void {
  const {
    quantity,
    saleAmount,
    initialCostPerHead,
    sharePercent,
    price,
    distributionCommission,
    feedCost,
  } = data;
  const perHead = (value: number) =>
    quantity > 0 ? formatNumberOrDash(value / quantity) : '';

  const hasInitialCost = initialCostPerHead > 0;
  const returned = initialCostPerHead * quantity;
  const gain = saleAmount - returned;
  const canSplit = hasInitialCost && sharePercent !== null;
  const investorGain = canSplit ? (gain * sharePercent) / 100 : 0;
  const propertyGain = gain - investorGain;
  const investorTotal = returned + investorGain;
  const investorNet = investorTotal - distributionCommission - feedCost;

  const labelX = MARGIN_X;
  const totalX = 300;
  const unitX = 380;
  let y = startY;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Total', totalX, y, { align: 'right' });
  doc.text('Unitario', unitX, y, { align: 'right' });
  doc.setLineWidth(0.6);
  doc.line(totalX - doc.getTextWidth('Total'), y + 2, totalX, y + 2);
  doc.line(unitX - doc.getTextWidth('Unitario'), y + 2, unitX, y + 2);

  const rows: [string, string, string][] = [
    [
      'Ingreso bruto de venta',
      formatNumberOrDash(saleAmount),
      perHead(saleAmount),
    ],
    [
      'Devolución de inversión',
      hasInitialCost ? formatNumberOrDash(returned) : '',
      hasInitialCost ? formatNumberOrDash(initialCostPerHead) : '',
    ],
    [
      'Ganancia bruta',
      hasInitialCost ? formatNumberOrDash(gain) : '',
      hasInitialCost ? perHead(gain) : '',
    ],
  ];
  for (const [label, total, unit] of rows) {
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.text(label, labelX, y);
    doc.text(unit, unitX, y, { align: 'right' });
    doc.text('Bs.', unitX + 6, y);
    doc.setFont('helvetica', 'bold');
    doc.text(total, totalX, y, { align: 'right' });
  }
  doc.setFont('helvetica', 'normal');
  doc.line(totalX - 70, y - 11, unitX, y - 11);

  autoTable(doc, {
    ...tableStyles,
    startY: y + 22,
    margin: { left: 300 },
    tableWidth: 470,
    head: [
      [
        '',
        'Particip.',
        'Bs. Ganad',
        'Tot Bs.',
        'Precio',
        'Comisión',
        'Alimento',
        'Tot. Bs.',
      ],
    ],
    body: [
      [
        'Inversionista',
        sharePercent !== null ? formatPercent(sharePercent) : '',
        canSplit ? formatNumberOrDash(investorGain) : '',
        canSplit ? formatNumberOrDash(investorTotal) : '',
        formatNumberOrDash(price),
        formatNumberOrDash(distributionCommission),
        formatNumberOrDash(feedCost),
        canSplit ? formatNumberOrDash(investorNet) : '',
      ],
      ['', '', '', '', '', '', '', ''],
      [
        'Propiedad',
        sharePercent !== null ? formatPercent(100 - sharePercent) : '',
        canSplit ? formatNumberOrDash(propertyGain) : '',
        '',
        formatNumberOrDash(price),
        // Datos de la propiedad (2026-12-29), solo si se eligió mostrarlos:
        // total = ganancia de la propiedad − comisión − alimento.
        data.property ? formatNumberOrDash(data.property.commission) : '-',
        data.property ? formatNumberOrDash(data.property.feedCost) : '-',
        data.property && canSplit
          ? formatNumberOrDash(
              propertyGain - data.property.commission - data.property.feedCost,
            )
          : '-',
      ],
    ],
    headStyles: { ...tableStyles.headStyles, fontStyle: 'normal' },
    columnStyles: {
      0: { halign: 'left', cellWidth: 75 },
      1: { halign: 'left' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
    },
    didParseCell: (cell) => {
      if (cell.section === 'body' && cell.row.index === 0) {
        cell.cell.styles.fillColor = SHADE;
      }
      if (cell.section === 'body' && cell.cell.raw === '-') {
        cell.cell.styles.halign = 'center';
      }
    },
  });
}
