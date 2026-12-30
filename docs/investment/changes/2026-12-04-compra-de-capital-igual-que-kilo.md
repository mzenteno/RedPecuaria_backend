# 2026-12-04 — La compra de capital se carga igual que la compra por kilo

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

A pedido del usuario: el Ingreso (compra) de una inversión de **capital** muestra los mismos
campos que el de una inversión por **kilo**. Corrige la decisión del 2026-11-29
(`2026-11-29-liquidaciones-de-capital.md`), donde la compra de capital solo pedía el monto en Bs.
La inversión por kilo no cambia y no hay cambios en la base de datos (los campos ya existían).

## Formulario (web `KardexEntryDialog` y móvil `MovementForm` / `kardex-calc`)

- La compra de capital pide **Peso bruto kg**, **Desbaste %** (con Desbaste kg y Peso neto kg
  calculados) y **Precio por kilo Bs.**; el subtotal es peso neto × precio por kilo, igual que
  en kilo y que en la venta de capital.
- Se quitó el campo **Entrada — Bs.** (`baseAmount`, que no se guardaba).
- Sin cambios: en capital el promedio sigue siendo un **monto** (Total Bs. / cantidad = costo
  por cabeza) y el Kardex sigue llevando el saldo en Bs.

## Saldo (`computeMovementDelta`)

En capital, los kilos del Ingreso **no suman** al saldo de kilos de la inversión, igual que los
de la Venta de capital no lo restan: el saldo de ese modo es el de dinero (`total`).

## PDF de liquidación de compra (web `liquidation-pdf.ts` y backend `kardex/pdf/liquidation-pdf.ts`)

La compra de capital usa la misma tabla que la compra por kilo (FECHA, DETALLE, CANT, PESO TOT,
DESB, PESO NET, PRECIO, MONTO, COMISIÓN, TOTAL BS). Se eliminó `drawCapitalPurchaseTable`.

## Movimientos viejos

Las compras de capital cargadas antes no tienen kilos: su PDF muestra "-" en las columnas de
peso. Al editarlas, el Total guardado se mantiene mientras no se toque un campo del que dependa
(peso, desbaste, precio, comisión o gastos); si se toca, se recalcula con peso neto × precio.
