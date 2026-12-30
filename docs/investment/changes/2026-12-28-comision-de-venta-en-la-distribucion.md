# 2026-12-28 — Venta (kilo y capital): la comisión va en la distribución

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

Pedido del usuario. Primero se hizo en la **Venta por kilo** y después, el mismo día, en la **Venta
de capital**. El Ingreso no cambia y no hay cambios en la base de datos.

## Regla

- La **Comisión %** de la Venta ya no calcula la "Comisión Bs." de la tabla (`commission`, que
  queda siempre en **0**). Calcula la **Comisión Bs. de la distribución** (`distributionCommission`),
  que antes se tipeaba.
- La base del % es la **parte del inversionista** = sus kilos × precio por kilo. Sus kilos son la
  devolución (peso inicial por cabeza × cantidad) más su % de participación
  (`investorSharePercent`) de la ganancia de kilos. Sin peso inicial o sin % de participación, la
  comisión da 0.
- El **Total** (Haber del Kardex) la incluye: subtotal + comisión de la distribución + gastos.

Ejemplo (venta de 263 torillos, 45 % de participación): peso neto 107.869,65 kg; devolución
168,76 × 263 = 44.383,88 kg; ganancia 63.485,77 kg, de la que al inversionista le toca 45 % =
28.568,60 kg; sus kilos son 72.952,48 × 27,20 = 1.984.307,36 Bs.; comisión 4 % = **79.372,29**;
Total = 2.934.054,48 + 79.372,29 = **3.013.426,77**.

## Formulario (web `KardexEntryDialog`, móvil `MovementForm` / `kardex-calc`)

La comisión, la comisión de la distribución y el total se recalculan **siempre**, también al abrir
una venta guardada antes, no solo al tocar un campo. La Comisión Bs. de la distribución se muestra
calculada y no se puede editar.

## PDF de liquidación de venta (web y backend)

Para una venta nueva (`commission` = 0) en inversión por kilo:

- La columna COMISIÓN sale en "-", con el % en el encabezado ("COMISIÓN 4%").
- El MONTO, el TOTAL BS y el **LÍQUIDO PAGABLE** no incluyen la comisión (se le descuenta a
  `total`).
- La comisión aparece solo en la distribución, donde se resta del total en Bs. del inversionista.

Las ventas guardadas antes, con `commission` > 0, salen igual que antes hasta que se editen y
guarden.

## Venta de capital (mismo día)

Misma regla y mismo PDF. La parte del inversionista se calcula en Bs., como en
`drawCapitalSaleDistribution`: devolución de inversión (costo inicial por cabeza × cantidad) más
su % de participación de la ganancia bruta (monto de venta − devolución). La comisión es
% × esa parte. Sin costo inicial o sin % de participación, la comisión da 0.

Web `computeCapitalSaleCommission`, móvil `kardex-calc.computeCapitalSaleCommission`. En el PDF,
`saleCommissionBelow` ya no excluye capital. El camino de kilo queda idéntico.
