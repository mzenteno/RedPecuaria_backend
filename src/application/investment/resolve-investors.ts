import type { InvestmentRepository } from '@domain/investment/repositories/investment.repository';

/** Inversionistas de una inversión para los listados: todos sus ids y,
 * aparte, los que ya tienen su parte terminada (`InvestmentInvestor.isFinished`,
 * 2026-11-08 — el diálogo "Selecciona un inversionista" de Inversiones
 * muestra Activa/Terminada por cada uno). Una sola consulta. */
export async function resolveInvestors(
  investmentRepository: InvestmentRepository,
  investmentId: string,
): Promise<{ investorIds: string[]; finishedInvestorIds: string[] }> {
  const investors =
    await investmentRepository.findInvestmentInvestors(investmentId);
  return {
    investorIds: investors.map((investor) => investor.userId),
    finishedInvestorIds: investors
      .filter((investor) => investor.isFinished)
      .map((investor) => investor.userId),
  };
}
