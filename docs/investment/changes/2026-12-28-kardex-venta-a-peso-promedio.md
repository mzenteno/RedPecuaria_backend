# 2026-12-28 — Kardex: la Venta sale a peso promedio (solo presentación)

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

Pedido del usuario: solo cambia **cómo se muestra el Kardex** de una inversión por **kilo**. La
liquidación de venta, el Haber, los datos guardados y el saldo guardado del inversionista no
cambian.

## Regla

En una Venta, la columna **Salida → Kilos** muestra **cantidad vendida × peso promedio justo antes
de la venta**, es decir, saldo de kilos ÷ saldo de cabezas (el que dejó la última Baja o, si no hubo
bajas, el del Ingreso). El promedio va sin redondear, así vender todo deja el saldo en 0. El peso
real vendido sigue en la liquidación.

**Saldo → Kilos** y el **"Saldo actual"** del encabezado usan ese mismo criterio.

**La venta no cambia el peso promedio:** el *Peso prom.* de la fila de la Venta muestra el promedio
del saldo justo antes de la venta (168,76 en el ejemplo), no el promedio real de lo vendido
(410,15, que sigue guardado en `avgWeight` y en la liquidación). Solo una Baja cambia el promedio.

Ejemplo (Compra 291 torillos, 2025):

| Movimiento | Salida kg | Saldo | Prom. |
|---|---|---|---|
| Ingreso 269 | — | 269 / 44.385,00 | 165,00 |
| Baja 5 | — | 264 / 44.385,00 | 168,13 |
| Baja 1 | — | 263 / 44.385,00 | 168,76 |
| Venta 263 | 44.385,00 (antes 107.869,65) | 0 / 0,00 (antes −63.484,65) | 168,76 (antes 410,15) |

## Implementación (backend; el web y el móvil no cambian)

- `KardexEntryRepositoryAdapter.findActiveByInvestment` recorre el historial completo en orden y
  recalcula, en memoria, `runningBalanceKilos` y, en cada Venta, `kardexExitKilos` y
  `kardexAvgWeight`. Devuelve
  `displayBalanceKilos`, que el caso de uso usa como `investorBalanceKilos` del encabezado.
- `KardexEntryMapper.toListResponse` manda `exitKilos = kardexExitKilos` y
  `avgWeight = kardexAvgWeight` en las Ventas.
- Lo usan la tabla del web, el PDF del Kardex (web y backend) y el Kardex del móvil, todos sobre el
  mismo endpoint.
- **La búsqueda por detalle se aplica ahora en memoria, después de calcular los saldos.** Antes iba
  en el SQL y el saldo corrido se calculaba solo con las filas encontradas.
- El saldo guardado (`investment_investors.balance_kilos`, `computeMovementDelta`) sigue con el peso
  real vendido.

## Capital (mismo día): la Venta sale a monto promedio

Mismo criterio, en Bs. y también solo presentación:

- En una Venta, **Monto prom.** muestra el promedio del saldo justo antes de la venta (saldo Bs. ÷
  cabezas): la venta no cambia el promedio.
- **Salida Bs.** = cantidad × ese promedio (campo nuevo `exitTotal` del listado). El **Haber**
  sigue siendo el `total` de la venta.
- En una Baja, **Monto prom.** = saldo Bs. ÷ cabezas que quedan. Solo la Baja cambia el promedio.
  En el saldo resta su "Total Bs." tipeado, como siempre (0 si no se carga).
- **Saldo Bs.** y el "Saldo actual" del encabezado (`displayBalanceTotal`, que el caso de uso usa
  como `investorTotal`) siguen este criterio.

Ejemplo (COMPRA DE 431):

| Movimiento | Monto prom. | Salida Bs. | Saldo |
|---|---|---|---|
| Ingreso 431 | 7.541,24 | — | 431 / 3.250.272,49 |
| Venta 80 | 7.541,24 (antes 8.961,01) | 603.298,84 (antes 730.082,54) | 351 / 2.646.973,65 |
| Baja 4 | 7.628,17 (antes —) | — | 347 / 2.646.973,65 |

Lo usan la tabla del web, los PDF del Kardex (web y backend) y el Kardex del móvil
(`exitTotal ?? haber` para la Salida de una venta de capital; `bajaAverage` ahora también en
capital).

## Venta que deja el saldo en 0 cabezas (mismo día, kilo y capital)

Si después de la venta el saldo queda en 0 cabezas, el *Peso/Monto prom.* de esa fila es **0**, y
el web lo muestra como "-", igual que las demás celdas en 0. La salida sigue calculándose con el
promedio previo. A pedido del usuario, también en kilo.
