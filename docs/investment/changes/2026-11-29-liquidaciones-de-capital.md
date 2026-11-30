# 2026-11-29 — Liquidaciones de compra y venta en inversiones de capital

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

Inversiones de tipo "dinero" (Capital en pantalla). La inversión "por kilo" no
cambia: en todo el código el cambio queda detrás de `isDinero` / `isCapital`.

**Sin cambios de base de datos**: se reusan columnas existentes.

## Compra (Ingreso) de capital

- Formulario: se tipea la "Entrada — Bs." (monto), Comisión %, Transporte y
  Otros gastos 1-3 con su descripción. "Precio por kilo" se oculta (no hay
  kilos) y se guarda en 0.
- PDF: **igual que la liquidación de compra por kilo**, sin las columnas que no
  aplican (PESO TOT, DESB, PESO NET). PRECIO = **monto / cantidad** (precio
  por cabeza), calculado, no se guarda. Los gastos van línea por línea, como en
  kilo.

## Venta de capital

- Formulario: igual que en kilo (peso bruto, desbaste %, precio por kilo,
  gastos y la sección "Distribución"), salvo que el valor inicial por cabeza
  (`initial_weight_per_head`) se rotula **"Costo inicial por cabeza Bs."**: en
  capital guarda Bs., no kg.
- PDF: la tabla de arriba es la de kilo. La distribución reparte **Bs.**, como
  la planilla de capital:
  - Ingreso bruto de venta = monto de la venta (unitario ÷ cabezas).
  - Devolución de inversión = costo inicial por cabeza × cabezas.
  - Ganancia bruta = ingreso bruto − devolución.
  - Bs. ganados = ganancia × % del inversionista / de la propiedad.
  - Tot Bs. del inversionista = devolución + sus Bs. ganados.
  - Tot. Bs. (a cobrar) = Tot Bs. − comisión − alimento.
  - Fila de la propiedad igual que en kilo ("-" en comisión, alimento y Tot. Bs.).
- Un primer intento usó la distribución de kilo tal cual: no sirve, porque en
  capital se tipea un costo en Bs. y el PDF lo trataba como kilos (ganancia
  negativa).
- **Saldo**: la venta de capital NO resta kilos (`computeMovementDelta`): el
  Ingreso de capital no suma kilos, así que restarlos dejaría el saldo de kilos
  en negativo. El saldo en Bs. no cambia.

Verificado contra la planilla de venta de 120 vacas: ingreso bruto
1.148.031,78; devolución 915.380,40; ganancia 232.651,38; a cobrar el
inversionista 982.594,77. La venta por kilo se regeneró y sale idéntica.

## Kardex de capital

- Compra: "Monto promedio" = Total Bs. (monto + comisión + gastos) / cantidad,
  el costo real por cabeza (igual al de la liquidación), para que Monto prom. ×
  Cant. = Entrada Bs. en el Kardex. Los movimientos ya cargados se corrigen al
  editarlos y guardarlos.
