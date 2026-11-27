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
Todas pasaban el 27/11/2026 en Linux. En Windows no se han ejecutado.
Las pruebas escriben registros en la base local: antes de grabar, borrar `.wrangler/state`,
volver a ejecutar `npm run db:local` y cargar de nuevo los datos de demostración.

## Pendiente
Antes de tocar nada, hacer una copia o `git init` + commit (la carpeta no tiene git).

1. **Rediseño.** Se ve muy simple y desperdicia espacio.
   - Panel: menú lateral, tarjetas de indicadores, gráficos en varias columnas, tablas compactas,
     detalle de solicitud al lado de la lista (hoy evaluación y venta quedan muy abajo),
     formularios en columnas (Reglas y Usuarios).
   - Revisar también el formulario público y la página de inicio.
   - Debe verse bien en computadora y en celular (390 px), sin desbordes.
   - Conservar textos de botones, etiquetas y `aria-label` cuando se pueda.

2. **Más datos de demostración y realistas** (`scripts/seed-demo-sales.mjs`).
   - Empresas, contactos y productos inventados, sin la palabra "DEMO". No usar empresas ni personas reales.
   - Correos con dominios reservados (`.example`).
   - Varios meses, sectores, sabores, etapas, motivos de pérdida, evaluaciones e historial.
   - Mantener un aviso discreto de "Datos simulados" en Ventas e Indicadores. Hoy el aviso se activa
     si el nombre empieza con "DEMO" (`demoRecords` en `lib/sales.ts`): cambiar esa detección,
     por ejemplo por el prefijo de id `00000000-0000-4000-8000-` que usa el seed.
   - El seed usa `INSERT OR IGNORE`: para reemplazar los datos viejos hay que borrar `.wrangler/state`.

## No romper
Roles y permisos, acceso solo desde localhost, flujo de ventas (no se saltan etapas),
IGV calculado en el servidor, consentimiento y las pruebas.
No presentar datos inventados como ventas, encuestas o aprobaciones reales de Food Solutions.

## Después del rediseño
Las capturas del informe quedan desactualizadas
(`../../INFORME CAPSTONE FINAL - GRUPO 02 v3.docx`, figuras A4.x). No editar el informe original.
