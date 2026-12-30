import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { GetInvestmentByIdUseCase } from '@application/investment/use-cases/get-investment-by-id.use-case';
import { ListKardexEntriesByInvestmentUseCase } from '@application/kardex/use-cases/list-kardex-entries-by-investment.use-case';
import { GetKardexEntryByIdUseCase } from '@application/kardex/use-cases/get-kardex-entry-by-id.use-case';
import {
  COMPANY_REPOSITORY,
  type CompanyRepository,
} from '@domain/company/repositories/company.repository';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '@domain/user/repositories/user.repository';
import {
  MOVEMENT_TYPE_REPOSITORY,
  type MovementTypeRepository,
} from '@domain/kardex/repositories/movement-type.repository';
import { KardexEntryMapper } from '../http/kardex-entry.mapper';
import type { KardexEntryListItemResponseDto } from '../http/dto/kardex-entry-list-item.response.dto';
import { buildKardexPdf } from './kardex-pdf';
import { buildLiquidationPdf } from './liquidation-pdf';

export interface PdfViewer {
  companyId: string;
  viewerIsInvestor: boolean;
  viewerUserId: string;
}

export interface GeneratedPdf {
  buffer: Buffer;
  fileName: string;
}

/** Tope de `GET /kardex-entries` — el PDF recorre todas las páginas. */
const PAGE_SIZE = 100;

/**
 * Genera en el backend los mismos PDF que arma la web en el navegador
 * (Kardex y liquidación de compra/venta), para la app móvil (2026-11-30).
 *
 * Junta los datos con los MISMOS casos de uso que usan los endpoints de
 * consulta — así hereda sus reglas de acceso: la inversión tiene que ser de
 * la empresa activa, un inversionista solo puede pedir su propio Kardex y no
 * ve las ventas de otros inversionistas — y los pasa por los mismos mappers
 * que el web recibe por HTTP (peso neto en el listado, etc.).
 */
@Injectable()
export class KardexPdfService {
  constructor(
    private readonly getInvestmentByIdUseCase: GetInvestmentByIdUseCase,
    private readonly listKardexEntriesByInvestmentUseCase: ListKardexEntriesByInvestmentUseCase,
    private readonly getKardexEntryByIdUseCase: GetKardexEntryByIdUseCase,
    @Inject(COMPANY_REPOSITORY)
    private readonly companyRepository: CompanyRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
    @Inject(MOVEMENT_TYPE_REPOSITORY)
    private readonly movementTypeRepository: MovementTypeRepository,
  ) {}

  async kardexPdf(
    input: PdfViewer & { investmentId: string; investorUserId: string },
  ): Promise<GeneratedPdf> {
    const { investment, propertyName, investmentTypeName } =
      await this.getInvestmentByIdUseCase.execute({
        investmentId: input.investmentId,
        companyId: input.companyId,
      });

    const entries: KardexEntryListItemResponseDto[] = [];
    for (let page = 1; ; page++) {
      const result = await this.listKardexEntriesByInvestmentUseCase.execute({
        page,
        pageSize: PAGE_SIZE,
        investmentId: input.investmentId,
        investorUserId: input.investorUserId,
        companyId: input.companyId,
        viewerIsInvestor: input.viewerIsInvestor,
        viewerUserId: input.viewerUserId,
      });
      entries.push(
        ...result.items.map((item) => KardexEntryMapper.toListResponse(item)),
      );
      if (result.items.length === 0 || page * result.pageSize >= result.total)
        break;
    }

    const buffer = buildKardexPdf({
      propertyName,
      investmentDescription: investment.description,
      gestion: investment.gestion,
      investmentTypeName,
      investorName: await this.userFullName(input.investorUserId),
      entries,
      companyLogoUrl: await this.companyLogoUrl(input.companyId),
    });
    return {
      buffer,
      fileName: `kardex-${propertyName}-${investment.gestion}.pdf`,
    };
  }

  async liquidationPdf(
    input: PdfViewer & {
      entryId: string;
      /** Venta: mostrar comisión, alimento y total de la propiedad. */
      showPropertyData?: boolean;
    },
  ): Promise<GeneratedPdf> {
    const entry = await this.getKardexEntryByIdUseCase.execute({
      entryId: input.entryId,
      companyId: input.companyId,
      viewerIsInvestor: input.viewerIsInvestor,
      viewerUserId: input.viewerUserId,
    });
    const dto = KardexEntryMapper.toResponse(entry);

    const movementType = await this.movementTypeRepository.findById(
      dto.movementTypeId,
    );
    if (
      !movementType ||
      (!movementType.isIngreso() && !movementType.isVenta())
    ) {
      throw new BadRequestException(
        'Solo los movimientos de Ingreso y Venta tienen liquidación',
      );
    }
    const kind = movementType.isIngreso() ? 'compra' : 'venta';

    const { investment, propertyName, investmentTypeName } =
      await this.getInvestmentByIdUseCase.execute({
        investmentId: dto.investmentId,
        companyId: input.companyId,
      });
    const investorName = dto.investorUserId
      ? await this.userFullName(dto.investorUserId)
      : '';

    const buffer = buildLiquidationPdf({
      kind,
      entry: dto,
      investorName,
      propertyName,
      companyLogoUrl: await this.companyLogoUrl(input.companyId),
      investorSharePercent: investment.investorSharePercent,
      isCapital: investmentTypeName === 'dinero',
      showPropertyData: input.showPropertyData ?? false,
    });
    const fileDate = dto.entryDate.replaceAll('-', '');
    return {
      buffer,
      fileName: `liquidacion-${kind}-${fileDate}-${investorName.replaceAll(' ', '_')}.pdf`,
    };
  }

  private async userFullName(userId: string): Promise<string> {
    const user = await this.userRepository.findById(userId);
    return user?.fullName ?? '';
  }

  private async companyLogoUrl(companyId: string): Promise<string | null> {
    const company = await this.companyRepository.findById(companyId);
    return company?.logoUrl ?? null;
  }
}
