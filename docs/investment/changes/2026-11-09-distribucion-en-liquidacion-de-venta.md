# 2026-11-09 — Distribución de la ganancia de kilos en la liquidación de venta

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

## Qué cambió

- **`investments.investor_share_percent`** (numeric 5,2, nullable): % de la ganancia de kilos que
  le toca al inversionista en una venta; la propiedad se queda con el resto. Se carga al
  crear/editar la inversión (opcional, 0–100). `null` = sin definir.
- **`kardex_entries`**: `initial_weight_per_head` (numeric 10,2), `distribution_commission` y
  `feed_cost` (numeric 14,2), todos `DEFAULT 0`. Se tipean en el diálogo de **Venta** (solo
  inversiones "por kilo"), en una sección "Distribución". **No entran en `total` ni en el saldo**:
  son datos para el PDF.
- Migración: `AddSaleDistributionFields`.
- **Liquidación de venta (PDF)**: la parte de abajo deja de ser una plantilla vacía.

## Fórmulas (calcadas de la planilla Excel del usuario)

- Peso neto de venta = kilos de salida − desbaste; unitario = ÷ cabezas.
- Devolución de kilos al inversionista = peso inicial por cabeza × cabezas.
- Ganancia de kilos en la propiedad = peso neto − devolución.
- Kg. ganados: inversionista = ganancia × %; propiedad = ganancia × (100 − %).
- Tot Kg. del inversionista = devolución + sus kg. ganados.
- Tot. Bs. del inversionista = Tot Kg. × precio por kilo − comisión − alimento.
- La propiedad no cobra en Bs.: comisión, alimento y Tot. Bs. van en "-".

Si falta el peso inicial, quedan en blanco la devolución, la ganancia y el reparto. Si falta el
%, quedan en blanco la participación y el reparto.

Verificado contra la planilla de referencia (4 vaquillas, 1.280 kg, 23,40 Bs/kg, 208,09 kg
iniciales, 45%, comisión 933,93, alimento 842,72): todos los valores coinciden, incluido
Tot. Bs. = 22.414,22.
