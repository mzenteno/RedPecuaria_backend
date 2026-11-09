/** Filtro de estado "Activas"/"Terminadas" en los listados de inversiones —
 * un string en vez de un booleano porque un `isFinished=false` en el query
 * string llega como texto y `@Type(() => Boolean)` lo convertiría en `true`.
 * Sin él, se traen ambos estados. */
export const INVESTMENT_STATUSES = ['active', 'finished'] as const;
export type InvestmentStatus = (typeof INVESTMENT_STATUSES)[number];

export function statusToIsFinished(
  status: InvestmentStatus | undefined,
): boolean | undefined {
  return status === undefined ? undefined : status === 'finished';
}
