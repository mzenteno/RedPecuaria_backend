import { Inject, Injectable } from '@nestjs/common';
import { Investment } from '@domain/investment/entities/investment';
import {
  INVESTMENT_REPOSITORY,
  type InvestmentRepository,
} from '@domain/investment/repositories/investment.repository';
import { InvestmentNotFoundException } from '@domain/investment/exceptions/investment-not-found.exception';
import {
  INVESTMENT_TYPE_REPOSITORY,
  type InvestmentTypeRepository,
} from '@domain/investment/repositories/investment-type.repository';
import { InvestmentTypeNotFoundException } from '@domain/investment/exceptions/investment-type-not-found.exception';
import { PropertyNotFoundException } from '@domain/property/exceptions/property-not-found.exception';
import {
  PROPERTY_REPOSITORY,
  type PropertyRepository,
} from '@domain/property/repositories/property.repository';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '@domain/user/repositories/user.repository';
import {
  USER_TYPE_REPOSITORY,
  type UserTypeRepository,
} from '@domain/user/repositories/user-type.repository';
import {
  USER_COMPANY_REPOSITORY,
  type UserCompanyRepository,
} from '@domain/auth/repositories/user-company.repository';
import {
  TRANSACTION_MANAGER,
  type TransactionManager,
} from '@domain/core/ports/transaction-manager.port';
import { validateInvestors } from '../validate-investors';
import { syncInvestmentFinished } from '../sync-investment-finished';

export interface UpdateInvestmentInput {
  investmentId: string;
  companyId: string;
  propertyId: string;
  gestion: number;
  description: string;
  /** Ver `Investment.investorSharePercent`. */
  investorSharePercent: number | null;
  investorUserIds: string[];
}

@Injectable()
export class UpdateInvestmentUseCase {
  constructor(
    @Inject(INVESTMENT_REPOSITORY)
    private readonly investmentRepository: InvestmentRepository,
    @Inject(INVESTMENT_TYPE_REPOSITORY)
    private readonly investmentTypeRepository: InvestmentTypeRepository,
    @Inject(PROPERTY_REPOSITORY)
    private readonly propertyRepository: PropertyRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(USER_TYPE_REPOSITORY)
    private readonly userTypeRepository: UserTypeRepository,
    @Inject(USER_COMPANY_REPOSITORY)
    private readonly userCompanyRepository: UserCompanyRepository,
    @Inject(TRANSACTION_MANAGER)
    private readonly transactionManager: TransactionManager,
  ) {}

  async execute(input: UpdateInvestmentInput): Promise<{
    investment: Investment;
    propertyName: string;
    investmentTypeName: string;
  }> {
    const investment = await this.investmentRepository.findById(
      input.investmentId,
    );
    if (!investment) {
      throw new InvestmentNotFoundException(input.investmentId);
    }

    // Fijo desde la creación (`Investment.update` no lo toca) — se resuelve
    // acá solo para poder devolver el nombre en la respuesta, no para
    // validar nada (no viene en `input`, no se puede cambiar).
    const investmentType = await this.investmentTypeRepository.findById(
      investment.investmentTypeId,
    );
    if (!investmentType) {
      throw new InvestmentTypeNotFoundException(investment.investmentTypeId);
    }

    const property = await this.propertyRepository.findById(
      investment.propertyId,
    );
    if (!property || property.companyId !== input.companyId) {
      throw new InvestmentNotFoundException(input.investmentId);
    }

    // Si `propertyId` cambió, la propiedad NUEVA también tiene que ser de
    // la empresa activa — mismo chequeo que `CreateInvestmentUseCase`, para
    // no poder "mudar" una inversión a una propiedad de otra empresa.
    // `finalProperty` es la que de verdad queda asignada — su nombre es el
    // que se devuelve (ya la tenemos acá, no hace falta que el controller
    // pida el catálogo aparte).
    let finalProperty = property;
    if (input.propertyId !== investment.propertyId) {
      const newProperty = await this.propertyRepository.findById(
        input.propertyId,
      );
      if (!newProperty || newProperty.companyId !== input.companyId) {
        throw new PropertyNotFoundException(input.propertyId);
      }
      finalProperty = newProperty;
    }

    await validateInvestors(input.investorUserIds, input.companyId, {
      userRepository: this.userRepository,
      userTypeRepository: this.userTypeRepository,
      userCompanyRepository: this.userCompanyRepository,
    });

    const saved = await this.transactionManager.run(async (ctx) => {
      investment.update({
        propertyId: input.propertyId,
        gestion: input.gestion,
        description: input.description,
        investorSharePercent: input.investorSharePercent,
      });
      const saved = await this.investmentRepository.save(investment, ctx);
      await this.investmentRepository.replaceInvestors(
        saved.id,
        input.investorUserIds,
        ctx,
      );
      // Cambiar la lista puede cambiar el estado derivado — ver
      // `syncInvestmentFinished`.
      return syncInvestmentFinished(saved, this.investmentRepository, ctx);
    });
    return {
      investment: saved,
      propertyName: finalProperty.name,
      investmentTypeName: investmentType.name,
    };
  }
}
