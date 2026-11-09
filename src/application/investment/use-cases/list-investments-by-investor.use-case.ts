import { Inject, Injectable } from '@nestjs/common';
import {
  INVESTMENT_REPOSITORY,
  type InvestmentRepository,
} from '@domain/investment/repositories/investment.repository';
import {
  PROPERTY_REPOSITORY,
  type PropertyRepository,
} from '@domain/property/repositories/property.repository';
import {
  INVESTMENT_TYPE_REPOSITORY,
  type InvestmentTypeRepository,
} from '@domain/investment/repositories/investment-type.repository';
import {
  PaginationParams,
  PaginatedResult,
} from '@domain/common/paginated-result';
import type { InvestmentWithInvestors } from './list-investments-by-property-paginated.use-case';
import { resolveInvestmentTypeNames } from '../resolve-investment-type-names';
import { resolveInvestors } from '../resolve-investors';

export interface ListInvestmentsByInvestorInput extends PaginationParams {
  /** En `mine` sale siempre de la sesión (`@CurrentUser('sub')`), nunca de
   * un parámetro del cliente — es "mis inversiones". En `by-investor` es
   * explícito, elegido en un combo (un administrador buscando a cualquier
   * inversionista de su empresa). */
  investorUserId: string;
  companyId: string;
  /** Solo lo manda `by-investor` — `mine` nunca lo usa. */
  propertyId?: string;
  /** Solo lo manda `mine` (pestañas "Activas"/"Terminadas"), ver
   * `FindInvestmentsByInvestorParams.investorIsFinished`. */
  investorIsFinished?: boolean;
  /** Solo lo manda `by-investor` (combo "Estado" de Inversiones), ver
   * `InvestmentListFilters.isFinished`. */
  isFinished?: boolean;
  /** Solo lo manda `mine`, ver `FindInvestmentsByInvestorParams.orderByGestion`. */
  orderByGestion?: boolean;
}

/**
 * Para "Mis inversiones" (Kardex) y para buscar-por-inversionista
 * (Inversiones): sus propias inversiones (donde aparece en
 * `investment_investors`), sin importar de qué propiedad sean — a
 * diferencia de `ListInvestmentsByPropertyPaginatedUseCase` (para el CRUD de
 * Inversiones, que elige una propiedad primero). Paginado en el servidor.
 */
@Injectable()
export class ListInvestmentsByInvestorUseCase {
  constructor(
    @Inject(INVESTMENT_REPOSITORY)
    private readonly investmentRepository: InvestmentRepository,
    @Inject(INVESTMENT_TYPE_REPOSITORY)
    private readonly investmentTypeRepository: InvestmentTypeRepository,
    @Inject(PROPERTY_REPOSITORY)
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(
    input: ListInvestmentsByInvestorInput,
  ): Promise<PaginatedResult<InvestmentWithInvestors>> {
    const result = await this.investmentRepository.findByInvestor(input);
    // Un inversionista puede participar en inversiones de distintas
    // propiedades — hay que resolver el nombre por fila (usado tanto por
    // "by-investor" como por "mine", ver `ListMyInvestmentsQueryDto`).
    // `investmentTypeName` es al revés: el catálogo completo son 2 filas,
    // se resuelve una sola vez para todo el listado.
    const investmentTypeNames = await resolveInvestmentTypeNames(
      this.investmentTypeRepository,
    );
    const items = await Promise.all(
      result.items.map(async (investment) => {
        const [investors, property] = await Promise.all([
          resolveInvestors(this.investmentRepository, investment.id),
          this.propertyRepository.findById(investment.propertyId),
        ]);
        return {
          investment,
          ...investors,
          propertyName: property?.name ?? '—',
          investmentTypeName:
            investmentTypeNames.get(investment.investmentTypeId) ?? '—',
        };
      }),
    );
    return { ...result, items };
  }
}
