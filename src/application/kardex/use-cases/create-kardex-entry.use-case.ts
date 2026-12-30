import { Inject, Injectable } from '@nestjs/common';
import {
  KardexEntry,
  KardexEntryFields,
} from '@domain/kardex/entities/kardex-entry';
import {
  KARDEX_ENTRY_REPOSITORY,
  type KardexEntryRepository,
} from '@domain/kardex/repositories/kardex-entry.repository';
import {
  MOVEMENT_TYPE_REPOSITORY,
  type MovementTypeRepository,
} from '@domain/kardex/repositories/movement-type.repository';
import { MovementTypeNotFoundException } from '@domain/kardex/exceptions/movement-type-not-found.exception';
import {
  INVESTMENT_REPOSITORY,
  type InvestmentRepository,
} from '@domain/investment/repositories/investment.repository';
import {
  INVESTMENT_TYPE_REPOSITORY,
  type InvestmentTypeRepository,
} from '@domain/investment/repositories/investment-type.repository';
import {
  PROPERTY_REPOSITORY,
  type PropertyRepository,
} from '@domain/property/repositories/property.repository';
import { InvestmentNotFoundException } from '@domain/investment/exceptions/investment-not-found.exception';
import { InvestmentTypeNotFoundException } from '@domain/investment/exceptions/investment-type-not-found.exception';
import { FirstKardexEntryMustBeIngresoException } from '@domain/kardex/exceptions/first-kardex-entry-must-be-ingreso.exception';
import { InvestmentInvestorNotFoundException } from '@domain/investment/exceptions/investment-investor-not-found.exception';
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '@domain/core/ports/transaction-manager.port';
import { assertInvestmentOwnership } from '../assert-investment-ownership';
import { assertKardexInvestor } from '../assert-kardex-investor';
import { computeMovementDelta } from '../compute-movement-delta';

export interface CreateKardexEntryInput extends KardexEntryFields {
  investmentId: string;
  companyId: string;
}

/**
 * Crea el movimiento de kardex y actualiza el saldo vigente de la
 * `Investment` en la misma transacción (cabecera + detalle no pueden
 * quedar inconsistentes, ver ARCHITECTURE.md §7 — mismo criterio que
 * `CreateInvestmentUseCase`).
 */
@Injectable()
export class CreateKardexEntryUseCase {
  constructor(
    @Inject(KARDEX_ENTRY_REPOSITORY)
    private readonly kardexEntryRepository: KardexEntryRepository,
    @Inject(MOVEMENT_TYPE_REPOSITORY)
    private readonly movementTypeRepository: MovementTypeRepository,
    @Inject(INVESTMENT_REPOSITORY)
    private readonly investmentRepository: InvestmentRepository,
    @Inject(INVESTMENT_TYPE_REPOSITORY)
    private readonly investmentTypeRepository: InvestmentTypeRepository,
    @Inject(PROPERTY_REPOSITORY)
    private readonly propertyRepository: PropertyRepository,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: CreateKardexEntryInput): Promise<KardexEntry> {
    await assertInvestmentOwnership(input.investmentId, input.companyId, {
      investmentRepository: this.investmentRepository,
      propertyRepository: this.propertyRepository,
    });

    const movementType = await this.movementTypeRepository.findById(
      input.movementTypeId,
    );
    if (!movementType) {
      throw new MovementTypeNotFoundException(input.movementTypeId);
    }

    await assertKardexInvestor(
      input.investorUserId,
      input.investmentId,
      this.investmentRepository,
    );
    // `assertKardexInvestor` ya garantiza que no es null acá.
    const investorUserId = input.investorUserId as string;

    // No puede haber una Baja o Venta sin stock previo — la primera
    // transacción de CADA inversionista en una inversión siempre es Ingreso.
    const hasAnyEntry = await this.kardexEntryRepository.hasAnyActiveEntry(
      input.investmentId,
      investorUserId,
    );
    if (!hasAnyEntry && !movementType.isIngreso()) {
      throw new FirstKardexEntryMustBeIngresoException(
        input.investmentId,
        investorUserId,
      );
    }

    return this.transactionManager.run(async (ctx) => {
      const investment = await this.investmentRepository.findById(
        input.investmentId,
        ctx,
      );
      if (!investment) {
        throw new InvestmentNotFoundException(input.investmentId);
      }
      const investmentType = await this.investmentTypeRepository.findById(
        investment.investmentTypeId,
        ctx,
      );
      if (!investmentType) {
        throw new InvestmentTypeNotFoundException(investment.investmentTypeId);
      }

      const entry = KardexEntry.create({
        investmentId: input.investmentId,
        fields: {
          entryDate: input.entryDate,
          detail: input.detail,
          liquidationDetail: input.liquidationDetail,
          liquidationTitle: input.liquidationTitle,
          movementTypeId: input.movementTypeId,
          investorUserId: input.investorUserId,
          avgWeight: input.avgWeight,
          entryQuantity: input.entryQuantity,
          entryKilos: input.entryKilos,
          exitQuantity: input.exitQuantity,
          exitKilos: input.exitKilos,
          total: input.total,
          pricePerKilo: input.pricePerKilo,
          shrinkageKilos: input.shrinkageKilos,
          shrinkagePercent: input.shrinkagePercent,
          initialWeightPerHead: input.initialWeightPerHead,
          distributionCommission: input.distributionCommission,
          feedCost: input.feedCost,
          propertyCommission: input.propertyCommission,
          propertyFeedCost: input.propertyFeedCost,
          transportDescription: input.transportDescription,
          otherExpensesDescription: input.otherExpensesDescription,
          otherExpenses2Description: input.otherExpenses2Description,
          otherExpenses3Description: input.otherExpenses3Description,
          commissionPercent: input.commissionPercent,
          commission: input.commission,
          transport: input.transport,
          otherExpenses: input.otherExpenses,
          otherExpenses2: input.otherExpenses2,
          otherExpenses3: input.otherExpenses3,
        },
      });
      const saved = await this.kardexEntryRepository.save(entry, ctx);

      const delta = computeMovementDelta({
        movementType,
        investmentType,
        avgWeight: input.avgWeight,
        entryQuantity: input.entryQuantity,
        entryKilos: input.entryKilos,
        exitQuantity: input.exitQuantity,
        exitKilos: input.exitKilos,
        shrinkageKilos: input.shrinkageKilos,
        total: input.total,
      });

      // `Investment.balance*` se mantiene como agregado de TODA la
      // inversión (suma de sus inversionistas) — y, desde 2026-10-14, el
      // mismo delta también se aplica al saldo propio del inversionista
      // (ver `InvestmentInvestor`), en la misma transacción.
      investment.applyBalanceDelta(delta);
      await this.investmentRepository.save(investment, ctx);

      const investmentInvestor =
        await this.investmentRepository.findInvestmentInvestor(
          input.investmentId,
          investorUserId,
          ctx,
        );
      if (!investmentInvestor) {
        throw new InvestmentInvestorNotFoundException(
          input.investmentId,
          investorUserId,
        );
      }
      investmentInvestor.applyBalanceDelta(delta);
      await this.investmentRepository.saveInvestmentInvestor(
        investmentInvestor,
        ctx,
      );

      return saved;
    });
  }
}
