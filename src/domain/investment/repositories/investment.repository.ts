import { TransactionContext } from '@domain/core/ports/transaction-manager.port';
import {
  PaginationParams,
  PaginatedResult,
} from '@domain/common/paginated-result';
import { Investment } from '../entities/investment';
import { InvestmentInvestor } from '../entities/investment-investor';

export const INVESTMENT_REPOSITORY = Symbol('InvestmentRepository');

export interface FindInvestmentsByInvestorParams extends PaginationParams {
  investorUserId: string;
  companyId: string;
  /** Filtro opcional — solo lo usa `GET /investments/by-investor` (la
   * pantalla de Inversiones); `GET /investments/mine` (Kardex) nunca lo
   * manda. */
  propertyId?: string;
  /** Filtro opcional por el estado del INVERSIONISTA (no el derivado de la
   * inversión, ver `InvestmentInvestor.isFinished`) — solo lo usa
   * `GET /investments/mine` (pestañas "Activas"/"Terminadas" de Kardex).
   * Sin él, trae ambos estados. */
  investorIsFinished?: boolean;
  /** Ver `InvestmentListFilters.isFinished`. */
  isFinished?: boolean;
  /** `true` → `gestion ASC, created_at DESC` (orden de "Mis inversiones" en
   * Kardex). Sin él, solo `created_at DESC` (búsqueda por inversionista de
   * la pantalla de Inversiones, igual que `by-gestion`/`by-property`). */
  orderByGestion?: boolean;
}

export interface FindInvestmentsByGestionParams extends PaginationParams {
  /** Opcional (2026-12-02): sin periodo, todas las de la empresa. */
  gestion?: number;
  companyId: string;
  propertyId?: string;
  investorUserId?: string;
  /** Ver `InvestmentListFilters.isFinished`. */
  isFinished?: boolean;
}

export interface FindInvestmentsByPropertyParams extends PaginationParams {
  propertyId: string;
  companyId: string;
  gestion?: number;
  investorUserId?: string;
  /** Ver `InvestmentListFilters.isFinished`. */
  isFinished?: boolean;
}

/** Documentación compartida de los filtros de la pantalla de Inversiones.
 * `isFinished`: estado de la INVERSIÓN (`Investment.isFinished`, derivado:
 * terminada = todos sus inversionistas terminados) — combo "Estado". Sin
 * él, trae ambos estados. */
export type InvestmentListFilters = Pick<
  FindInvestmentsByGestionParams,
  'isFinished'
>;

export interface InvestmentRepository {
  findById(id: string, ctx?: TransactionContext): Promise<Investment | null>;
  /** Inversiones activas donde `investorUserId` es inversionista, de una
   * empresa puntual (a través de la cadena `Investment → Property →
   * Company`), paginado — usado tanto por "Mis inversiones" (Kardex,
   * `investorUserId` siempre de la sesión) como por buscar-por-inversionista
   * (Inversiones, `investorUserId` explícito). */
  findByInvestor(
    params: FindInvestmentsByInvestorParams,
    ctx?: TransactionContext,
  ): Promise<PaginatedResult<Investment>>;
  /** Inversiones activas de una gestión puntual, de cualquier propiedad de
   * la empresa, paginado — para la pantalla de Inversiones, que elige
   * "Gestión" primero (`propertyId`/`investorUserId` quedan como filtros
   * opcionales adicionales, resueltos en el servidor, no del lado del
   * cliente — con paginación real, filtrar solo la página ya traída daría
   * un resultado incompleto). */
  findActiveByCompanyAndGestion(
    params: FindInvestmentsByGestionParams,
    ctx?: TransactionContext,
  ): Promise<PaginatedResult<Investment>>;
  /** Inversiones activas de una propiedad puntual, paginado — para la
   * pantalla de Inversiones, cuando "Propiedad" es el único filtro elegido
   * (ni "Gestión" ni "Inversionista"). `gestion`/`investorUserId` quedan
   * como filtros opcionales adicionales, mismo criterio que los otros dos
   * métodos "by-*". */
  findActiveByPropertyPaginated(
    params: FindInvestmentsByPropertyParams,
    ctx?: TransactionContext,
  ): Promise<PaginatedResult<Investment>>;
  save(investment: Investment, ctx?: TransactionContext): Promise<Investment>;
  /** Ids de los usuarios inversionistas de una inversión. */
  findInvestorIds(
    investmentId: string,
    ctx?: TransactionContext,
  ): Promise<string[]>;
  /** Reemplaza el conjunto completo de inversionistas (borra los que no
   * estén en la lista nueva, agrega los que falten) — no hay "editar
   * aporte" todavía, es solo la lista de quiénes participan. */
  replaceInvestors(
    investmentId: string,
    userIds: string[],
    ctx?: TransactionContext,
  ): Promise<void>;
  /** El vínculo (inversión, inversionista) con su saldo propio — ver
   * `InvestmentInvestor`. `null` si ese usuario no es inversionista de esta
   * inversión (fila inexistente en `investment_investors`). */
  findInvestmentInvestor(
    investmentId: string,
    userId: string,
    ctx?: TransactionContext,
  ): Promise<InvestmentInvestor | null>;
  /** Todos los vínculos de una inversión, con su saldo y estado — para
   * recalcular `Investment.isFinished`, ver `syncInvestmentFinished`. */
  findInvestmentInvestors(
    investmentId: string,
    ctx?: TransactionContext,
  ): Promise<InvestmentInvestor[]>;
  saveInvestmentInvestor(
    investmentInvestor: InvestmentInvestor,
    ctx?: TransactionContext,
  ): Promise<InvestmentInvestor>;
}
