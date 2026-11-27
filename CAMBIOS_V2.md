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

Son 124 solicitudes simuladas (junio a noviembre de 2026) con empresas, contactos y productos inventados y correos `.example`. Sus ids empiezan con `00000000-0000-4000-8000-`; por eso Ventas e Indicadores muestran el aviso «Datos simulados». No son ventas reales. El script se puede volver a ejecutar: reemplaza solo esos registros.


# Versión 2.1 (27/11/2026)

## Diseño del panel
- Menú lateral (en celular se abre con el botón «Abrir menú»), tarjetas de indicadores y gráficos en dos columnas.
- La lista de solicitudes y el detalle están lado a lado: ficha, compatibilidad, evaluación técnica, venta e historial sin bajar.
- Reglas y Usuarios: tabla y formulario en columnas. Catálogo: vista previa de los sabores. Reportes, Catálogo y Contenido usan los mismos títulos y tablas.
- Se quitó el texto «Solicitudes · Local» del menú.

## Solicitudes
- Referencia corta en pantallas, ficha, cotización y comprobante del formulario público: `SOL-` + los últimos 6 caracteres del id (ej. `SOL-000111`). El id real no cambia; el CSV lo conserva en la columna «Identificador interno». El buscador encuentra por la referencia.
- La lista muestra la fase comercial (Muestra enviada, Cotizada, Ganada, No compró) y tiene un filtro por fase.
- Etiquetas de estado y de fase con el mismo ancho y en una sola línea.

## Ventas
- «No compró» es el texto visible de la etapa `Perdida`; en la base se sigue guardando `Perdida`.
- Seguimiento comercial: si no compró, el paso 3 dice «No compró» en rojo suave, con el motivo y el paso al que llegó. Los pasos que no alcanzó aparecen tachados.
- Embudo de Ventas: «No compró» en rojo suave.

## Validaciones (también en el servidor)
- No se guarda una evaluación técnica idéntica a la vigente (409). El botón se desactiva mientras guarda o si no hay cambios.
- No se registra una cotización idéntica a la guardada (409). El botón se desactiva si no hay cambios.
- Con la venta Ganada o Perdida, la evaluación técnica queda solo como lectura y el servidor rechaza cambios (409).

## Pruebas
- `tests/sales-api.mjs` pasa de 16 a 19 casos: evaluación idéntica, cotización idéntica, evaluación bloqueada con venta ganada y perdida, fase comercial en el listado.
- `tests/request-export.cjs` ahora comprueba la referencia corta en la ficha.
- En Windows pasan todas: acceptance 19, catalog 19, closure 19, reports 10, roles 16, sales 19, compat 5 y request-export.

# Versión 2.2 (27/11/2026)

## Cotización y ficha en PDF
- «Descargar cotización» y «Descargar ficha» descargan un PDF A4, generado en el navegador con `pdf-lib` (MIT, sin conexión). Antes eran HTML y texto.
- Encabezado verde con el logo, número (COT-000111 / SOL-000111) y fecha.
- Cotización: bloque con los datos del cliente; tabla con producto, cantidad, precio por kg e importe; subtotal, IGV 18 % y total destacados a la derecha.
- Condiciones: validez de 15 días (con la fecha límite), plazo de entrega y forma de pago «por confirmar» y sujeta a la aprobación de la muestra.
- Nombre de quien la emite (la cuenta que la descarga) y espacio para la conformidad del cliente.
- Ficha: mismo estilo, con el requerimiento técnico en tabla y la evaluación técnica si existe.
- No incluye RUC, dirección, teléfono ni cuentas bancarias de Food Solutions. El pie aclara que es un documento académico sin valor comercial ni tributario.
- Tildes y ñ se ven bien; los textos largos se ajustan y pasan de página si hace falta. Los emojis y símbolos que la fuente estándar del PDF no tiene se omiten.
- El comprobante del formulario público («Descargar solicitud») sigue siendo de texto.

## Pruebas
- Nueva: `node tests/pdf-docs.cjs` (6 casos, sin servidor): A4, numeración y textos difíciles.

# Ajuste (27/11/2026)
- Las tarjetas de indicadores ajustan el tamaño del número al ancho de pantalla: montos como «S/ 289,324.20» ya no se cortan con «…» (revisado a 390, 1024, 1280, 1440 y 1920 px).
- Capturas nuevas para el informe en `outputs/capturas/informe/` (ver su LEEME.md, que también lista los textos del informe que quedaron desactualizados).
