# Food Solutions v2 — contexto para continuar

Proyecto Capstone (UPN, Grupo 02). Uso académico: no se publicará. Responder en español, claro y breve.

## Situación
El docente dijo que el sistema "era solo una landing page" y preguntó si tenía ventas. Se agregó:
cuentas con roles, reglas de compatibilidad, indicadores y ventas
(evaluación técnica "Preparar muestra" → muestra enviada → cotización → ganada o perdida).
Se entrega un informe y, probablemente, una grabación del sistema.

## Cómo correrlo (Windows)
Doble clic en `INICIAR.bat`, o:
`npm install --legacy-peer-deps`, `node scripts/setup-local.mjs`, `npm run build`, `npm run db:local`,
`node scripts/seed-demo-sales.mjs`, `npm run dev`.
Panel: http://localhost:5173/admin (usuario vacío; contraseña en `.dev.vars`; no mostrarla ni copiarla al chat).
Reglas de ejemplo: `scripts/seed-demo-rules.sql` (INICIAR.bat las carga).

## Dónde está cada cosa
- Panel: `app/admin`, `components/admin/*` (principal: `requests-panel.tsx`, `sales-panel.tsx`, `deal-editor.tsx`)
- Estilos: `app/globals.css` (hay reglas `@media print` para reportes)
- API: `app/api/*` · Lógica: `lib/*` · Migraciones: `drizzle/` y `scripts/migrate-local.mjs`
- Cambios de esta versión: `CAMBIOS_V2.md`

## Pruebas
Con el servidor encendido: `node tests/<archivo>.mjs` para acceptance-api (19), catalog-api (19),
closure-api (19), reports-api (10), roles-api (16), sales-api (16); además `node tests/compat.mjs` (5).
sales-api tiene 19 casos desde la v2.1. Todas pasan en Windows (27/11/2026).
Las pruebas escriben registros en la base local: antes de grabar, borrar `.wrangler/state`,
volver a ejecutar `npm run db:local` y cargar de nuevo los datos de demostración.

## Hecho el 27/11/2026 (commit posterior a `3ab8f82`, el respaldo)
- Panel rediseñado: menú lateral (en celular se abre con "Abrir menú"), tarjetas, gráficos en dos columnas
  (`components/admin/charts.tsx`), lista y detalle lado a lado, Reglas y Usuarios con tabla + formulario.
  Página pública revisada: sin cambios, ya se veía bien en 390 px.
- `scripts/seed-demo-sales.mjs`: 124 solicitudes simuladas (jun–nov 2026), sin "DEMO", correos `.example`.
  Es repetible: borra y recrea solo los ids con prefijo `00000000-0000-4000-8000-`.
- "Datos simulados" se detecta por ese prefijo (`isSimulated` en `lib/sales.ts`).
- Pruebas en Windows: las 7 suites pasan (107 casos desde la v2.1).
- v2.1: referencia corta SOL-xxxxxx, fase comercial y filtro, «No compró» (solo texto; en la base sigue «Perdida»),
  sin evaluaciones ni cotizaciones idénticas, evaluación solo lectura con venta cerrada. Detalle en CAMBIOS_V2.md.
- v2.2: cotización y ficha en PDF A4 (`lib/pdf-docs.ts`, dependencia `pdf-lib`). Prueba: `node tests/pdf-docs.cjs`.
- Cuentas creadas por el usuario (tecnico, brayan): conservarlas al limpiar la base.

## No romper
Roles y permisos, acceso solo desde localhost, flujo de ventas (no se saltan etapas),
IGV calculado en el servidor, consentimiento y las pruebas.
No presentar datos inventados como ventas, encuestas o aprobaciones reales de Food Solutions.

## Después del rediseño
Las capturas del informe quedan desactualizadas
(`../../INFORME CAPSTONE FINAL - GRUPO 02 v3.docx`, figuras A4.x). No editar el informe original.
