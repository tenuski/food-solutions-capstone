// Genera datos FICTICIOS para la demostración. Todas las empresas empiezan con "DEMO".
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import './sites-env.mjs';

const quote = v => v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replaceAll("'", "''")}'`;
const insert = (table, row) => `INSERT OR IGNORE INTO ${table} (${Object.keys(row).join(',')}) VALUES (${Object.values(row).map(quote).join(',')});`;
const companies = ['DEMO Lácteos Andinos', 'DEMO Bebidas del Sur', 'DEMO Helados Lima', 'DEMO Panificadora Norte', 'DEMO Néctares Costa'];
const products = [['Bebidas', 'Limón', 3.2], ['Lácteos', 'Fresa', 4.4], ['Helados', 'Vainilla', 6.5], ['Panificación', 'Fresa', 5.6], ['Bebidas', 'Maracuyá', 3.0]];
const stages = ['Ganada', 'Ganada', 'Ganada', 'Perdida', 'Ganada', null, 'Cotizada', 'Ganada', 'Cotizada', null, 'Perdida', 'Muestra enviada'];
const sql = [];
stages.forEach((stage, i) => {
  const n = String(i + 1).padStart(12, '0');
  const id = `00000000-0000-4000-8000-${n}`;
  const [application, flavor, ph] = products[i % products.length];
  const company = companies[i % companies.length];
  const day = offset => new Date(Date.UTC(2026, 8, 3 + i * 6 + offset, 15)).toISOString();
  sql.push(insert('requests', { id, payload: JSON.stringify({ application, flavor, stage: 'Pruebas piloto', company, name: 'Contacto ficticio', email: 'demo@example.test', product: `Producto de demostración ${i + 1}`, process: i % 3 ? 'Pasteurización' : '', ph: String(ph), restrictions: i % 3 ? 'Sin colorantes' : '', consent: true }), status: stage ? 'Contactada' : 'Nueva', created_at: day(0), updated_at: day(0) }));
  if (!stage) return;
  sql.push(insert('request_events', { id: `demo-event-${n}`, request_id: id, kind: 'Estado', detail: 'Nueva → Contactada (demostración)', created_at: day(0).replace('T15', 'T21') }));
  sql.push(insert('request_reviews', { request_id: id, reviewer: 'Evaluador ficticio', outcome: 'Preparar muestra', note: 'Evaluación de demostración.', revision: id, updated_at: day(1) }));
  const quoted = stage !== 'Muestra enviada';
  const quantity = quoted ? 20 + i * 5 : 0;
  const price = quoted ? 4500 + (i % 4) * 750 : 0;
  const total = Math.round(quantity * price * 1.18);
  sql.push(insert('request_events', { id: `demo-sale-${n}`, request_id: id, kind: 'Venta', detail: `${stage} (demostración)`, created_at: day(4) }));
  sql.push(insert('deals', { request_id: id, stage, product: quoted ? `Sabor ${flavor.toLowerCase()} (demo)` : '', quantity_kg: quantity, unit_price_cents: price, total_cents: total, lost_reason: stage === 'Perdida' ? 'Precio fuera de presupuesto (demo)' : '', quoted_at: quoted ? day(2) : null, closed_at: stage === 'Ganada' || stage === 'Perdida' ? day(4) : null, revision: id, updated_at: day(4) }));
});
mkdirSync('outputs', { recursive: true });
writeFileSync('outputs/seed-demo-sales.sql', sql.join('\n'));
const run = spawnSync(process.execPath, ['--import', './scripts/sites-env.mjs', './node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', '--local', '--config', 'dist/server/wrangler.json', '--persist-to', '.wrangler/state', '--file', 'outputs/seed-demo-sales.sql'], { stdio: 'inherit' });
if (run.status !== 0) process.exit(run.status ?? 1);
console.log('Datos de demostración cargados.');
