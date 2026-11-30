# 2026-10-25 — Precio por kilo y gastos en Ingreso/Venta del Kardex

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

## Qué cambió

- **`kardex_entries`**: columnas nuevas `price_per_kilo` (numeric 12,2), `commission`,
  `transport` y `other_expenses` (numeric 14,2), todas `NOT NULL DEFAULT 0`. Migración
  `AddPriceAndExpensesToKardexEntries`.
- **`KardexEntryFields`** y los DTOs de alta/edición las agregan (obligatorias, `>= 0`).
  `KardexEntryResponseDto` (detalle) las devuelve. El listado no, porque solo se muestran en
  el diálogo.
- **`total` pasa a ser el total final**: subtotal + comisión + transporte + otros gastos.
  Lo calcula el formulario y el backend lo guarda tal cual, así Debe/Haber, el saldo
  (`computeMovementDelta`), el PDF y los promedios siguen sin cambios.
- **Frontend (`KardexEntryDialog`)**, solo en Ingreso/Venta:
  - Modo "kilo": cantidad, kilos, peso promedio (calc.), **precio por kilo**, subtotal
    (kilos × precio, calc.).
  - Modo "dinero" (mismo orden de campos, 2026-10-26): cantidad, **Entrada/Salida — Bs.**,
    monto promedio (calc., sin gastos), precio por kilo (**solo informativo**, no hay kilos) y
    subtotal (= Entrada/Salida Bs.).
  - Después: Comisión, Transporte, Otros gastos y **Total Bs.**, ahora calculado.

## Decisiones de diseño

- **Los gastos se suman también en Venta** (pedido explícito del usuario), no se restan.
- **Sin precio por cabeza en modo "dinero"**: se tipea el monto directo. El precio por kilo se
  muestra y se guarda para que ambos modos tengan el mismo formulario, pero no calcula nada.
- **En modo "dinero" el saldo incluye los gastos**, porque ahí `total` es el saldo físico.
- **Movimientos existentes**: gastos en 0 y, en modo "kilo", `price_per_kilo = ROUND(total /
  kilos, 2)`. Como ese precio es redondeado, el formulario recalcula el total **solo cuando el
  usuario toca** cantidad/kilos/precio/monto/gastos/tipo. Si abre un movimiento viejo y solo
  cambia el detalle, su `total` queda exacto.
- **El backend no recalcula `total`**: sigue el criterio previo (dato que manda el cliente).

## 2026-11-08 — Desbaste en el Ingreso

- **`kardex_entries.shrinkage_kilos`** (numeric 12,2, default 0), migración
  `AddShrinkageKilosToKardexEntries`. Se tipea a mano en kg, solo en Ingreso de inversiones
  "por kilo".
- **Subtotal = (kilos de entrada − desbaste) × precio por kilo.** El saldo de kilos del Kardex y el
  peso promedio del diálogo siguen usando el peso total (`entry_kilos`): el desbaste solo afecta
  lo que se paga.
- Liquidación de compra (PDF): "DESB 5%" muestra el desbaste en kg ("-" si es 0), "PESO NET" =
  peso tot − desbaste, y el peso promedio se calcula sobre el peso neto.
- El frontend valida que el desbaste no supere los kilos de entrada; el backend solo valida `>= 0`.
- **Venta (mismo día):** el desbaste también aplica a la Venta, con la misma regla:
  subtotal = (kilos de salida − desbaste) × precio, y el saldo descuenta los kilos de salida
  completos. La liquidación de venta muestra DESB 5% y PESO NET igual que la de compra.

## 2026-11-09 — El Kardex usa el peso NETO

Corrige la decisión del 2026-11-08: a pedido del usuario, el Kardex trabaja con el **peso neto**
(kilos − desbaste), no con el peso total.

- **Saldo** (`computeMovementDelta`, recibe `shrinkageKilos`): Ingreso suma el peso neto, Venta
  resta el peso neto.
- **Saldo corrido** (SQL del listado): mismo criterio.
- **Listado** (`KardexEntryMapper.toListResponse`): `entryKilos`/`exitKilos` vienen en neto, así la
  tabla y el PDF del Kardex muestran el peso neto. El detalle (`toResponse`) sigue en peso total,
  porque el diálogo de edición lo necesita.
- **Peso promedio** del movimiento: peso neto / cantidad.
- Migración `UseNetKilosInKardexBalances`: corrige el saldo de kilos guardado (inversión e
  inversionista) y el peso promedio de los movimientos activos que ya tenían desbaste.

## 2026-11-11 — Desbaste y comisión en porcentaje

- El usuario tipea **Desbaste %** (del peso bruto) y **Comisión %** (del
  subtotal). Nuevas columnas `shrinkage_percent` y `commission_percent`
  (`numeric(5,2)`, migración `1790100000000`).
- `shrinkage_kilos` y `commission` se siguen guardando, calculados por el
  formulario (peso bruto × % / 100 y subtotal × % / 100). El saldo, la tabla
  y los PDFs no cambian de cálculo.
- La migración completa el % de los movimientos existentes a partir de lo
  ya cargado (redondeado a 2 decimales), sin tocar los kg/Bs. guardados. El
  formulario recalcula los kg/Bs. solo si cambia algo de lo que dependen.
- La liquidación de compra/venta muestra el % en el encabezado
  ("DESB 2%", "COMISIÓN 3%").

## 2026-11-14 — Otros gastos 1, 2 y 3

- "Otros gastos" pasa a ser tres: `other_expenses` (1, la columna que ya
  existía), `other_expenses_2` y `other_expenses_3`, cada uno con su
  descripción (migración `1790200000000`). Los tres se suman al `total`.
- La liquidación de compra/venta muestra una línea por cada uno que tenga
  monto, con su descripción (o "Otros gastos" si está vacía).
