# 2026-12-29 — Comisión, alimento y total de la propiedad en la distribución

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

Pedido del usuario: en la liquidación de **venta**, la fila **Propiedad** del cuadro de participación
puede mostrar **Comisión**, **Alimento** y **Tot. Bs.**, que antes salían con "-". Aplica a kilo y a
capital. **No cambia ningún otro cálculo**: ni el total, ni el saldo, ni la fila del inversionista.

## Datos

- **Base de datos:** migración `1790500000000-AddPropertyDistributionToKardexEntries`, con las
  columnas `property_commission` y `property_feed_cost` (`numeric(14,2)`, default 0).
- **Formulario (web y móvil):** en la sección *Distribución* de la Venta, dos campos nuevos escritos
  a mano: "Comisión propiedad Bs." y "Alimento propiedad Bs.".
- **Total de la propiedad:**
  - Kilo: kg ganados de la propiedad × precio − comisión − alimento.
  - Capital: ganancia de la propiedad en Bs. − comisión − alimento.
  - Si no hay reparto (falta el peso o costo inicial, o el %), sale "-".

## Al generar el PDF

Solo para la liquidación de **venta**, se pregunta *"¿Mostrar los datos de la propiedad (comisión,
alimento y total) en la distribución?"*:

- **Web:** diálogo con **Sí** / **No**. Con No, o cerrando el diálogo, la fila sale como antes.
- **Móvil:** la misma pregunta. El backend recibe `GET /kardex-entries/:id/liquidation-pdf?showPropertyData=true`.

La liquidación de compra se genera directo, sin preguntar.

## Solo el administrador elige (mismo día)

La pregunta aparece **solo si quien genera la liquidación de venta es un administrador** (Admin o
Super Admin). El **Inversionista** la recibe siempre sin los datos de la propiedad y sin pregunta.
El backend aplica la misma regla: `showPropertyData` se ignora si el usuario es inversionista
(`isInvestor` del token).

Primero se implementó al revés por un malentendido y se corrigió el mismo día.
