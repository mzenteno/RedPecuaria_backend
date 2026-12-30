# 2026-12-28 — La Baja por kilo recalcula el peso promedio

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

Regla del negocio: **el peso promedio solo cambia con una Baja.** Si en el contrato no hay bajas,
el peso promedio nunca cambia. Una Baja **no resta kilos**: el peso comprado se queda y se
reparte entre las cabezas que quedan.

Caso real: un Ingreso de 269 cabezas con 44.385 kg netos (promedio 165,00) y una Baja de 5.
Después de la baja quedan 264 cabezas y 44.385 kg, y el promedio pasa a ser
44.385 / 264 = **168,13**.

## Formulario (web `KardexEntryDialog` y móvil `MovementForm` / `kardex-calc`), solo inversión por kilo

- La Baja pide la cantidad y muestra **Peso promedio**, que se calcula solo y no se edita:
  saldo de kilos ÷ (saldo de cabezas − cabezas dadas de baja). El saldo es el del inversionista
  antes de la baja: el actual en un alta; al editar, el anterior a ese movimiento (su saldo
  corrido menos su propio efecto).
- Ya no existe el campo "Salida — kilos": `avgWeight` (que el backend resta del saldo de kilos en
  una Baja) se manda siempre en 0.
- La Baja de capital no cambia: el "Total Bs." se sigue tipeando.

## Tabla y PDF del Kardex

La columna "Peso prom." de una fila de Baja muestra saldo de kilos ÷ saldo de cabezas de esa fila,
que es el mismo número del formulario (168,13 en el ejemplo).

## Backend (sin cambios en la base de datos)

La regla también se aplica en el backend, para que valga aunque un cliente mande kilos en una Baja:
`computeMovementDelta` da `kilos: 0` para la Baja y el saldo corrido de kilos del listado
(`kardex-entry.repository.adapter.ts`) ya no resta `avg_weight` en una Baja. Antes de este cambio
la única Baja en la base (id 9) ya tenía 0 kg, así que ningún saldo guardado quedó desfasado.

**Limitación:** una Baja nueva con fecha anterior a otros movimientos usa el saldo actual, no el
saldo a esa fecha.
