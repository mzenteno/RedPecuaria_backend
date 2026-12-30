# 2026-12-28 — Título de la liquidación separado del detalle

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

A pedido del usuario, en Kilo y en Capital, el Ingreso y la Venta llevan **tres** textos:

| Campo | Dónde sale |
|---|---|
| Detalle del Kardex (`detail`) | Fila del Kardex y PDF del Kardex |
| **Título de la liquidación** (`liquidationTitle`, nuevo) | Título del PDF: "LIQUIDACIÓN DE " + título |
| Detalle de la liquidación (`liquidationDetail`) | Columna DETALLE de la tabla del PDF |

Hasta ahora `liquidationDetail` cumplía las dos funciones de la liquidación (ver
`2026-12-08-detalle-de-liquidacion.md`). La Baja no tiene liquidación: ambos van vacíos.

- **Base de datos:** migración `1790400000000-AddLiquidationTitleToKardexEntries`, columna
  `liquidation_title varchar(255) NOT NULL DEFAULT ''`. Los Ingresos y Ventas existentes copian
  su `liquidation_detail`, así sus PDF salen igual que antes.
- **Backend:** el campo está en la entidad de dominio, la entidad TypeORM, el adapter, los casos de
  uso y los DTO.
- **PDF de liquidación (web y backend):** título = `liquidationTitle` o, si está vacío,
  `liquidationDetail` o `detail`.
- **Formularios (web y móvil):** "Título de la liquidación" y "Detalle de la liquidación", los dos
  obligatorios en Ingreso y Venta. En el web se validan antes de la confirmación de guardado.

Excepción al contrato por kilo cerrado: el usuario pidió explícitamente que esto aplique también a
kilo.
