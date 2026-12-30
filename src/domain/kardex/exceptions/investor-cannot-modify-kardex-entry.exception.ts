import {
  DomainException,
  DomainExceptionCode,
} from '@domain/common/domain.exception';

/** Un usuario Inversionista no puede editar ni eliminar movimientos del
 * Kardex (Ingreso, Baja, Venta) — a pedido del usuario, 2026-12-29. */
export class InvestorCannotModifyKardexEntryException extends DomainException {
  constructor() {
    super(
      'Un inversionista no puede editar ni eliminar movimientos del Kardex',
      DomainExceptionCode.FORBIDDEN,
    );
  }
}
