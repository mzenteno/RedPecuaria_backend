import { KardexEntry } from '@domain/kardex/entities/kardex-entry';
import { KardexEntryWithRunningBalance } from '@domain/kardex/repositories/kardex-entry.repository';
import { KardexEntryResponseDto } from './dto/kardex-entry.response.dto';
import { KardexEntryListItemResponseDto } from './dto/kardex-entry-list-item.response.dto';

export class KardexEntryMapper {
  static toResponse(entry: KardexEntry): KardexEntryResponseDto {
    return {
      id: entry.id,
      investmentId: entry.investmentId,
      ...entry.fields,
      createdAt: entry.createdAt,
    };
  }

  static toListResponse(
    item: KardexEntryWithRunningBalance,
  ): KardexEntryListItemResponseDto {
    const {
      entry,
      runningBalanceQuantity,
      runningBalanceKilos,
      runningBalanceTotal,
      movementTypeName,
      investorName,
      debe,
      haber,
    } = item;
    return {
      id: entry.id,
      entryDate: entry.fields.entryDate,
      detail: entry.fields.detail,
      movementTypeName,
      investorName,
      // Venta en modo "kilo" (2026-12-28): el promedio del saldo previo — la
      // venta no cambia el peso promedio. Solo para mostrar.
      avgWeight: item.kardexAvgWeight ?? entry.fields.avgWeight,
      entryQuantity: entry.fields.entryQuantity,
      // El listado (tabla y PDF del Kardex) muestra el PESO NETO —
      // kilos − desbaste (2026-11-09), mismo criterio que el saldo
      // (`computeMovementDelta`). El detalle (`toResponse`) sigue
      // devolviendo el peso total: el diálogo de edición lo necesita.
      entryKilos: entry.fields.entryKilos - entry.fields.shrinkageKilos,
      exitQuantity: entry.fields.exitQuantity,
      // Venta en modo "kilo" (2026-12-28): cantidad × peso promedio previo
      // (`kardexExitKilos`), solo para mostrar.
      exitKilos:
        item.kardexExitKilos ??
        entry.fields.exitKilos - entry.fields.shrinkageKilos,
      runningBalanceQuantity,
      runningBalanceKilos,
      runningBalanceTotal,
      debe,
      haber,
      exitTotal: item.kardexExitTotal,
    };
  }
}
