# 2026-12-08 — Detalle de la liquidación separado del detalle del Kardex

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

A pedido del usuario, el Ingreso y la Venta llevan **dos** textos:

- **Detalle del Kardex** (`detail`, ya existía): el texto de la fila en la tabla y el PDF del Kardex.
- **Detalle de la liquidación** (`liquidationDetail`, nuevo): el texto de la liquidación de
  compra/venta (título "LIQUIDACIÓN DE …" y columna DETALLE).

La Baja no tiene liquidación: solo lleva el detalle del Kardex y `liquidationDetail` va vacío.

## Base de datos

Migración `1790300000000-AddLiquidationDetailToKardexEntries`: columna
`kardex_entries.liquidation_detail varchar(255) NOT NULL DEFAULT ''`. Los Ingresos y Ventas
existentes copian su `detail`, así sus liquidaciones salen igual que antes. Corre sola al
levantar el backend (`migrationsRun: true`).

## Backend

`liquidationDetail` en la entidad de dominio, la entidad TypeORM, el adapter, los casos de uso
de alta/edición y los DTO de request (`@IsString() @MaxLength(255)`, puede venir vacío) y de
respuesta. El PDF de liquidación (`kardex/pdf/liquidation-pdf.ts`) lo usa y, si está vacío, cae
al `detail`.

## Web y móvil

- El campo "Detalle" pasa a llamarse **Detalle del Kardex**.
- Debajo del tipo de movimiento, solo en Ingreso y Venta, aparece **Detalle de la liquidación**,
  obligatorio. En la web se valida antes de la confirmación de guardado.
- El PDF de liquidación del web (`lib/liquidation-pdf.ts`) usa el mismo criterio que el backend.
