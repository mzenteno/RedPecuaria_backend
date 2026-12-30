# El inversionista no edita ni elimina movimientos del Kardex

**Fecha:** 2026-12-29 · Aplica a contratos por kilo y por capital.

## Regla

Un usuario **Inversionista** no puede **editar** ni **eliminar** movimientos
del Kardex (Ingreso, Baja, Venta). Solo el administrador puede hacerlo.
Crear movimientos no cambia: sigue dependiendo del permiso del menú.

## Implementación

- **Backend:** `PATCH /kardex-entries/:id` y `PATCH /kardex-entries/:id/deactivate`
  reciben `isInvestor` del usuario logueado (`viewerIsInvestor` en los casos
  de uso). Si es inversionista responden **403**
  (`InvestorCannotModifyKardexEntryException`), aunque tenga permiso del menú.
- **Web** (`kardex/page.tsx`) y **móvil** (`kardex-view.tsx`): se ocultan las
  acciones Editar y Eliminar cuando el usuario es inversionista.
