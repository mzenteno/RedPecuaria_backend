import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { CreateKardexEntryUseCase } from '@application/kardex/use-cases/create-kardex-entry.use-case';
import { UpdateKardexEntryUseCase } from '@application/kardex/use-cases/update-kardex-entry.use-case';
import { DeactivateKardexEntryUseCase } from '@application/kardex/use-cases/deactivate-kardex-entry.use-case';
import { ListKardexEntriesByInvestmentUseCase } from '@application/kardex/use-cases/list-kardex-entries-by-investment.use-case';
import { GetKardexEntryByIdUseCase } from '@application/kardex/use-cases/get-kardex-entry-by-id.use-case';
import { SetKardexInvestorFinishedUseCase } from '@application/kardex/use-cases/set-kardex-investor-finished.use-case';
import { CurrentUser } from '@infrastructure/common/http/current-user.decorator';
import { CreateKardexEntryRequestDto } from './dto/create-kardex-entry.request.dto';
import { UpdateKardexEntryRequestDto } from './dto/update-kardex-entry.request.dto';
import { ListKardexEntriesQueryDto } from './dto/list-kardex-entries.query.dto';
import { SetKardexInvestorFinishedRequestDto } from './dto/set-kardex-investor-finished.request.dto';
import { KardexEntryResponseDto } from './dto/kardex-entry.response.dto';
import { KardexEntryListItemResponseDto } from './dto/kardex-entry-list-item.response.dto';
import { KardexEntryMapper } from './kardex-entry.mapper';
import { PaginatedResponseDto } from '@infrastructure/common/http/paginated-response.dto';
import { KardexPdfQueryDto } from './dto/kardex-pdf.query.dto';
import { KardexPdfService, type GeneratedPdf } from '../pdf/kardex-pdf.service';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

/** `investmentId` explícito (igual criterio que `propertyId` en
 * `InvestmentController`) — `companyId` siempre implícito por sesión,
 * validado contra la cadena Investment → Property → Company. */
@Controller('kardex-entries')
export class KardexEntryController {
  constructor(
    private readonly createKardexEntryUseCase: CreateKardexEntryUseCase,
    private readonly updateKardexEntryUseCase: UpdateKardexEntryUseCase,
    private readonly deactivateKardexEntryUseCase: DeactivateKardexEntryUseCase,
    private readonly listKardexEntriesByInvestmentUseCase: ListKardexEntriesByInvestmentUseCase,
    private readonly getKardexEntryByIdUseCase: GetKardexEntryByIdUseCase,
    private readonly setKardexInvestorFinishedUseCase: SetKardexInvestorFinishedUseCase,
    private readonly kardexPdfService: KardexPdfService,
  ) {}

  @Post()
  async create(
    @Body() dto: CreateKardexEntryRequestDto,
    @CurrentUser('companyId') companyId: string,
  ): Promise<KardexEntryResponseDto> {
    const entry = await this.createKardexEntryUseCase.execute({
      companyId,
      ...dto,
    });
    return KardexEntryMapper.toResponse(entry);
  }

  /** "Finalizar"/"Reactivar" la parte de UN inversionista en una inversión
   * (ver `SetKardexInvestorFinishedUseCase`). Ruta literal declarada ANTES
   * de `@Patch(':id')` — si no, `:id` la capturaría como un id. */
  @Patch('investor-status')
  @HttpCode(HttpStatus.NO_CONTENT)
  async setInvestorFinished(
    @Body() dto: SetKardexInvestorFinishedRequestDto,
    @CurrentUser('companyId') companyId: string,
  ): Promise<void> {
    await this.setKardexInvestorFinishedUseCase.execute({
      companyId,
      ...dto,
    });
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateKardexEntryRequestDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('isInvestor') isInvestor: boolean,
  ): Promise<KardexEntryResponseDto> {
    const entry = await this.updateKardexEntryUseCase.execute({
      entryId: id,
      companyId,
      viewerIsInvestor: isInvestor,
      ...dto,
    });
    return KardexEntryMapper.toResponse(entry);
  }

  @Patch(':id/deactivate')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deactivate(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('isInvestor') isInvestor: boolean,
  ): Promise<void> {
    await this.deactivateKardexEntryUseCase.execute({
      entryId: id,
      companyId,
      viewerIsInvestor: isInvestor,
    });
  }

  /**
   * `meta` trae `totalDebe`/`totalHaber` además de lo de siempre — la suma
   * de TODO el historial activo de la inversión (no solo la página), para
   * el footer de la tabla del frontend (ver `KardexEntriesPage` del
   * dominio, y el change de este cambio). También trae el saldo VIGENTE del
   * inversionista (`investorBalance*`, ver `ListKardexEntriesByInvestmentResult`)
   * — "Saldo actual" en el frontend ya no puede salir de
   * `Investment.balanceQuantity`/`balanceKilos`/`total` (eso es el agregado
   * de TODOS los inversionistas desde 2026-10-14). No se agranda
   * `PaginatedResponseDto`/`PaginationMeta` para esto — son compartidos por
   * cualquier listado paginado de la app, que no necesita estos campos.
   */
  @Get()
  async list(
    @Query() query: ListKardexEntriesQueryDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('isInvestor') isInvestor: boolean,
    @CurrentUser('sub') userId: string,
  ): Promise<
    PaginatedResponseDto<KardexEntryListItemResponseDto> & {
      meta: {
        totalDebe: number;
        totalHaber: number;
        investorBalanceQuantity: number;
        investorBalanceKilos: number;
        investorTotal: number;
        investorIsFinished: boolean;
      };
    }
  > {
    const page = query.page ?? DEFAULT_PAGE;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const result = await this.listKardexEntriesByInvestmentUseCase.execute({
      page,
      pageSize,
      investmentId: query.investmentId,
      investorUserId: query.investorUserId,
      companyId,
      search: query.search,
      viewerIsInvestor: isInvestor,
      viewerUserId: userId,
    });
    return {
      data: result.items.map((item) => KardexEntryMapper.toListResponse(item)),
      meta: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
        totalDebe: result.totalDebe,
        totalHaber: result.totalHaber,
        investorBalanceQuantity: result.investorBalanceQuantity,
        investorBalanceKilos: result.investorBalanceKilos,
        investorTotal: result.investorTotal,
        investorIsFinished: result.investorIsFinished,
      },
    };
  }

  /**
   * PDF del Kardex de un inversionista (para la app móvil; el web lo arma en
   * el navegador). Mismas reglas de acceso que `GET /kardex-entries`.
   * Declarada ANTES de `@Get(':id')`: si no, `:id` capturaría "pdf".
   */
  @Get('pdf')
  async kardexPdf(
    @Query() query: KardexPdfQueryDto,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('isInvestor') isInvestor: boolean,
    @CurrentUser('sub') userId: string,
  ): Promise<StreamableFile> {
    const pdf = await this.kardexPdfService.kardexPdf({
      investmentId: query.investmentId,
      investorUserId: query.investorUserId,
      companyId,
      viewerIsInvestor: isInvestor,
      viewerUserId: userId,
    });
    return toPdfFile(pdf);
  }

  /** Liquidación de compra (Ingreso) o de venta (Venta) de un movimiento, en
   * PDF (para la app móvil). Mismas reglas de acceso que `GET :id`. */
  @Get(':id/liquidation-pdf')
  async liquidationPdf(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('isInvestor') isInvestor: boolean,
    @CurrentUser('sub') userId: string,
    // `?showPropertyData=true` (2026-12-29): la liquidación de venta muestra
    // comisión, alimento y total de la propiedad en la distribución.
    @Query('showPropertyData') showPropertyData?: string,
  ): Promise<StreamableFile> {
    const pdf = await this.kardexPdfService.liquidationPdf({
      // Un Inversionista nunca recibe los datos de la propiedad; solo un
      // administrador puede pedirlos.
      showPropertyData: !isInvestor && showPropertyData === 'true',
      entryId: id,
      companyId,
      viewerIsInvestor: isInvestor,
      viewerUserId: userId,
    });
    return toPdfFile(pdf);
  }

  /**
   * Detalle completo de un movimiento (con `total`) — a propósito una ruta
   * aparte de `list()`: el listado es liviano (solo lo que se muestra en la
   * tabla, ver `KardexEntryListItemResponseDto`), el diálogo de edición del
   * frontend pide esto en vez de depender de la fila del listado (ver el
   * change de este cambio). `:id` va DESPUÉS de `list()` (ruta literal
   * `GET /kardex-entries`, sin segmento extra) — no hay conflicto de orden
   * entre ambas, pero mismo criterio que `InvestmentController`/
   * `UserController`.
   */
  @Get(':id')
  async getById(
    @Param('id') id: string,
    @CurrentUser('companyId') companyId: string,
    @CurrentUser('isInvestor') isInvestor: boolean,
    @CurrentUser('sub') userId: string,
  ): Promise<KardexEntryResponseDto> {
    const entry = await this.getKardexEntryByIdUseCase.execute({
      entryId: id,
      companyId,
      viewerIsInvestor: isInvestor,
      viewerUserId: userId,
    });
    return KardexEntryMapper.toResponse(entry);
  }
}

function toPdfFile(pdf: GeneratedPdf): StreamableFile {
  return new StreamableFile(pdf.buffer, {
    type: 'application/pdf',
    disposition: `attachment; filename="${encodeURIComponent(pdf.fileName)}"`,
  });
}
