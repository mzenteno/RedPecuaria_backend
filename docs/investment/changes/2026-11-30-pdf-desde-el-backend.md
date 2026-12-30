# 2026-11-30 — PDF del Kardex y liquidaciones generados por el backend (app móvil)

**Rama:** main
**Commit(s):** _pendiente — se completa al commitear este cambio_

La app móvil necesita los mismos PDF que el web (Kardex, liquidación de compra y de venta).
Decisión del usuario: **el web no se toca** (sigue armándolos en el navegador) y el backend
expone endpoints nuevos que los generan para el móvil.

## Endpoints nuevos (`KardexEntryController`)

- `GET /kardex-entries/pdf?investmentId=&investorUserId=` → PDF del Kardex de un inversionista.
  Declarado **antes** de `GET /kardex-entries/:id` (si no, `:id` capturaría "pdf").
- `GET /kardex-entries/:id/liquidation-pdf` → liquidación de compra (Ingreso) o de venta (Venta).
  Una Baja responde 400 (no tiene liquidación).

Responden el archivo (`StreamableFile`, `application/pdf`). `ResponseInterceptor` deja pasar un
`StreamableFile` sin el envoltorio JSON (ningún endpoint anterior devolvía archivos).

## Reglas de acceso

`KardexPdfService` junta los datos con los **mismos casos de uso** de los endpoints de consulta
(`GetInvestmentByIdUseCase`, `ListKardexEntriesByInvestmentUseCase`, `GetKardexEntryByIdUseCase`)
y los mismos mappers (`KardexEntryMapper`): hereda que la inversión tenga que ser de la empresa
activa, que un inversionista solo pueda pedir su propio Kardex y que no vea ventas de otros.

## Código portado del web

`infrastructure/kardex/pdf/kardex-pdf.ts` y `liquidation-pdf.ts` son copia de
`frontend/src/lib/kardex-pdf.ts` y `liquidation-pdf.ts` (mismas versiones de `jspdf` 4.2.1 y
`jspdf-autotable` 5.0.8). Solo cambian la entrada/salida:

- devuelven el PDF como `Buffer` en vez de `doc.save()`;
- el logo (`pdf-logo.ts`) se lee del `data:` URI de la empresa con `getImageProperties` de jsPDF
  (en Node no hay `<canvas>`): PNG, JPEG y WEBP funcionan; un logo **SVG se omite** (el web sí lo
  dibuja, porque lo convierte con canvas).

**Si cambia el diseño o un cálculo de un PDF, hay que cambiarlo en los dos lados.**

## Verificado

Se generaron con el código del backend y con el del web los mismos 4 casos (compra de capital de
75 torillos, venta de capital de 120 vacas, venta por kilo de 2 vaquitas y un Kardex de capital):
el texto y su disposición (`pdftotext -layout`) son idénticos en los 4. El logo PNG de la empresa
se dibuja; un SVG se omite sin error.
