import { Investment } from '@domain/investment/entities/investment';
import { InvestmentResponseDto } from './dto/investment.response.dto';
import { InvestmentListItemResponseDto } from './dto/investment-list-item.response.dto';
import type { InvestmentWithInvestors } from '@application/investment/use-cases/list-investments-by-property-paginated.use-case';

export class InvestmentMapper {
  static toResponse(
    investment: Investment,
    investorIds: string[],
    propertyName: string,
    investmentTypeName: string,
  ): InvestmentResponseDto {
    return {
      id: investment.id,
      propertyId: investment.propertyId,
      propertyName,
      investmentTypeId: investment.investmentTypeId,
      investmentTypeName,
      gestion: investment.gestion,
      description: investment.description,
      investorSharePercent: investment.investorSharePercent,
      balanceQuantity: investment.balanceQuantity,
      balanceKilos: investment.balanceKilos,
      total: investment.total,
      isFinished: investment.isFinished,
      createdAt: investment.createdAt,
      investorIds,
    };
  }

  static toListResponse({
    investment,
    investorIds,
    finishedInvestorIds,
    propertyName,
    investmentTypeName,
  }: InvestmentWithInvestors): InvestmentListItemResponseDto {
    return {
      id: investment.id,
      propertyId: investment.propertyId,
      propertyName,
      investmentTypeId: investment.investmentTypeId,
      investmentTypeName,
      gestion: investment.gestion,
      description: investment.description,
      isFinished: investment.isFinished,
      createdAt: investment.createdAt,
      investorIds,
      finishedInvestorIds,
    };
  }
}
