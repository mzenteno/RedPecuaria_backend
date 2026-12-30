/*
 * Formato de números y fechas de los PDF — copia de
 * `frontend/src/lib/format-number.ts` y `format-date.ts` (es-BO: punto de
 * miles, coma decimal, 2 decimales; "-" para el 0), para que el PDF del
 * backend salga con los mismos textos que el del web.
 */
const NUMBER_FORMAT = new Intl.NumberFormat('es-BO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatNumber(value: number): string {
  return NUMBER_FORMAT.format(value);
}

export function formatNumberOrDash(value: number): string {
  return value === 0 ? '-' : formatNumber(value);
}

export function formatCountOrDash(value: number): string {
  return value === 0 ? '-' : String(value);
}

/** Fecha pura `YYYY-MM-DD` → `DD/MM/YYYY`, sin pasar por `Date` (evita el
 * corrimiento de un día por huso horario). */
export function formatDateOnly(dateOnly: string): string {
  const [year, month, day] = dateOnly.split('-');
  return `${day}/${month}/${year}`;
}
