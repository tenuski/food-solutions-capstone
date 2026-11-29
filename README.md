# Plataforma web Food Solutions

Proyecto Capstone de Ingeniería de Sistemas Computacionales, Universidad Privada del Norte (2026-2, Grupo 02).

**Título:** Plataforma web corporativa con orientador interactivo de sabores para la optimización del proceso de atención comercial en la empresa Food Solutions.

Es un proyecto académico que se ejecuta en una computadora local. No está publicado en internet.

## Qué hace

**Página pública**
- Presenta la empresa y sus aplicaciones: bebidas, lácteos, helados y panificación.
- Orienta de forma preliminar según aplicación, perfil de sabor y etapa del proyecto.
- Registra la solicitud técnica con validación y consentimiento, y entrega una referencia.

**Panel interno (`/admin`)**
- Solicitudes: búsqueda, filtros, estados, evaluación técnica e historial.
- Seguimiento comercial: muestra, cotización en PDF con IGV y venta ganada o perdida.
- Ventas, indicadores, reportes, reglas de compatibilidad, catálogo, contenido y usuarios.

| Rol | Puede |
| --- | --- |
| Administrador | Usar todo el panel y gestionar usuarios. |
| Comercial | Cambiar estados y gestionar ventas. |
| Área técnica | Evaluar solicitudes y mantener reglas. |

## Tecnologías

React 19, TypeScript, Vinext/Vite, Cloudflare D1 (SQLite) en local, Drizzle, Zod, pdf-lib, Three.js y GSAP.

## Instalación

Requiere Node.js 22.13 o superior.

En Windows basta con ejecutar `INICIAR.bat`: instala, prepara la base, carga los datos de demostración y levanta el servidor.

De forma manual:

```bash
npm install --legacy-peer-deps
node scripts/setup-local.mjs
npm run build
npm run db:local
npm run dev
```

- Página: http://localhost:5173/
- Panel: http://localhost:5173/admin

En el primer ingreso se deja el usuario vacío y se usa la contraseña de instalación, que `setup-local.mjs` genera en el archivo `.dev.vars`. Ese archivo no se sube al repositorio.

La base se crea vacía. Para cargar datos de demostración (después de `build` y `db:local`):

```bash
node scripts/seed-demo-sales.mjs
node --import ./scripts/sites-env.mjs node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file scripts/seed-demo-rules.sql
```

## Pruebas

Con el servidor encendido:

```bash
node tests/acceptance-api.mjs
node tests/catalog-api.mjs
node tests/closure-api.mjs
node tests/reports-api.mjs
node tests/roles-api.mjs
node tests/sales-api.mjs
node tests/compat.mjs
node tests/pdf-docs.cjs
node tests/request-export.cjs
```

Las pruebas escriben registros en la base local. En la ejecución del 27/11/2026 aprobaron los 113 casos.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `app/` | Páginas y rutas de API |
| `components/` | Interfaz pública y del panel |
| `lib/` | Lógica y validaciones |
| `db/`, `drizzle/` | Esquema (11 tablas) y migraciones |
| `scripts/` | Preparación, datos de demostración y respaldo |
| `tests/` | Pruebas |

## Limitaciones

- No envía correos y no está publicado con HTTPS.
- Las reglas de compatibilidad incluidas son de demostración, sin validación de laboratorio. La orientación es preliminar.
- Las empresas, personas y ventas de los datos de demostración son inventadas.
- `npm audit` reportó alertas en dependencias (27/11/2026) que deben resolverse antes de publicar.

## Equipo

Aiquipa Arce, Harold Antony · Arquinigo Huerta, Brayan · Cordova Alcantara, Cesar Alonso · Mendoza Catalan, Alison Alejandra · Mendoza Yauri, Francis Uriel Delfin · Tarrillo Quintana, Miguel Angel

Docente: Ing. Edward Jose Flores Masias
