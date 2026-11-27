# Versión 2 (27/11/2026)
- Cuentas individuales con roles: administrador, comercial y área técnica. La contraseña de instalación sigue entrando como administrador.
- Motor de reglas de compatibilidad (apoyo a la decisión, solo visible en el panel).
- Indicadores de atención: tiempo hasta la primera atención, atendidas, fichas completas y pendientes de más de 12 h.
- La evaluación técnica se firma con el nombre de la cuenta.

Sigue siendo local (localhost). No envía correos ni está publicada.

## Instalar
    npm ci --legacy-peer-deps
    npm run build
    node scripts/setup-local.mjs
    npm run db:local
    npm run dev

Reglas de ejemplo (de demostración, no validadas por laboratorio), después de db:local:
    npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file scripts/seed-demo-rules.sql

## Pruebas (con npm run dev activo)
    node tests/roles-api.mjs
    node tests/compat.mjs

## Módulo de ventas

Flujo por solicitud: evaluación técnica con decisión «Preparar muestra» → muestra enviada → cotización → venta ganada o perdida.

- Pestaña **Ventas**: montos cerrados y cotizados, cierre y conversión, embudo, ventas por mes, sabores y clientes.
- En el detalle de la solicitud: seguimiento comercial y cotización descargable (abrir el archivo e imprimir como PDF).
- Solo Administrador y Comercial avanzan una venta. Las ventas cerradas no se modifican. IGV 18 % calculado en el servidor, en céntimos.
- Tabla nueva `deals` (`drizzle/0004_sales.sql`), API `/api/sales` y `/api/requests/{id}/deal`.
- Prueba: `node tests/sales-api.mjs` (16 casos).

### Datos de demostración (ficticios)

Después de `npm run build` y `npm run db:local`:

    node scripts/seed-demo-sales.mjs

Reglas de ejemplo:

    npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file scripts/seed-demo-rules.sql

Todas las empresas de ejemplo empiezan con «DEMO» y el tablero lo advierte. No son ventas reales.
