import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const base = 'http://localhost:5173';
const run = randomUUID().slice(0, 8);
let passed = 0, failed = 0, admin = '';
async function test(description, action) {
  try { await action(); passed++; console.log('APROBADO', description); }
  catch (e) { failed++; console.log('FALLIDO', description, e.message); }
}
const api = (route, method = 'GET', body, cookie = admin, origin = base) => fetch(base + route, { method, headers: { 'Content-Type': 'application/json', Origin: origin, ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
async function login(password, username = '') {
  const r = await api('/api/admin/session', 'POST', { username, password }, '');
  assert.equal(r.status, 200);
  return r.headers.get('set-cookie').split(';')[0];
}
admin = await login(readFileSync('.dev.vars', 'utf8').match(/^LOCAL_ADMIN_PASSWORD=(.+)$/m)[1].trim());
async function request() {
  const id = randomUUID();
  assert.equal((await api('/api/requests', 'POST', { requestId: id, application: 'Bebidas', flavor: `Sabor ${run}`, stage: 'Idea inicial', company: `DEMO VENTAS ${run}`, name: 'Prueba', email: 'demo@example.test', product: 'Bebida demo', ph: '3', process: '', restrictions: '', consent: true }, '')).status, 201);
  return id;
}
const id = await request();
const url = `/api/requests/${id}/deal`;
const get = async () => (await (await api(url)).json());
const put = (body, cookie) => api(url, 'PUT', body, cookie);
const quotation = { stage: 'Cotizada', product: 'Sabor demo', quantityKg: 12.5, unitPrice: 40.1 };
let revision = null;
async function advance(change) {
  const r = await put({ ...change, revision });
  assert.equal(r.status, 200, await r.clone().text());
  const { deal } = await r.json(); revision = deal.revision; return deal;
}
await test('Ventas exige sesión', async () => { assert.equal((await api('/api/sales', 'GET', null, '')).status, 401); assert.equal((await api(url, 'GET', null, '')).status, 401); });
await test('Origen externo rechazado', async () => assert.equal((await api(url, 'PUT', { stage: 'Muestra enviada', revision }, admin, 'https://other.example')).status, 403));
await test('Sin aprobación técnica no hay muestra', async () => assert.equal((await put({ stage: 'Muestra enviada', revision })).status, 409));
await test('No se cotiza sin muestra', async () => assert.equal((await put({ ...quotation, revision })).status, 409));
await test('No se gana sin cotizar', async () => assert.equal((await put({ stage: 'Ganada', revision })).status, 409));
const review = { reviewer: 'Evaluador demo', outcome: 'Preparar muestra', note: 'Nota de prueba automatizada.' };
const reviewRevision = (await (await api(`/api/requests/${id}/followup`, 'PUT', { ...review, revision: null })).json()).review.revision;
await test('Evaluación idéntica no se guarda de nuevo', async () => {
  assert.equal((await api(`/api/requests/${id}/followup`, 'PUT', { ...review, revision: reviewRevision })).status, 409);
  const { events } = await (await api(`/api/requests/${id}/followup`)).json();
  assert.equal(events.filter(e => e.kind === 'Evaluación técnica').length, 1);
});
await test('El área técnica no registra ventas', async () => {
  const password = randomUUID();
  await api('/api/users', 'POST', { username: `tec-${run}`, name: 'Demo técnico', role: 'tecnico', password });
  assert.equal((await put({ stage: 'Muestra enviada', revision }, await login(password, `tec-${run}`))).status, 403);
});
await test('Muestra enviada tras aprobación marca al cliente contactado', async () => {
  assert.equal((await advance({ stage: 'Muestra enviada' })).stage, 'Muestra enviada');
  const { requests } = await (await api('/api/requests')).json();
  assert.equal(requests.find(r => r.id === id).status, 'Contactada');
  assert.equal(requests.find(r => r.id === id).deal_stage, 'Muestra enviada');
  assert.equal((await get()).sampleSent, true);
});
await test('Montos no válidos rechazados', async () => { for (const change of [{ quantityKg: 0 }, { unitPrice: -1 }, { unitPrice: 1.234 }, { product: '' }, { totalCents: 1 }]) assert.equal((await put({ ...quotation, ...change, revision })).status, 400, JSON.stringify(change)); });
await test('Cotización calcula IGV en el servidor', async () => assert.equal((await advance(quotation)).totalCents, 59148));
await test('Cotización idéntica rechazada', async () => assert.equal((await put({ ...quotation, revision })).status, 409));
await test('Revisión obsoleta rechazada', async () => assert.equal((await put({ ...quotation, revision: randomUUID() })).status, 409));
await test('Venta ganada conserva el monto', async () => { const d = await advance({ stage: 'Ganada' }); assert.equal(d.totalCents, 59148); assert(d.closedAt); });
await test('Una venta cerrada no cambia', async () => assert.equal((await put({ stage: 'Perdida', lostReason: 'Intento posterior', revision })).status, 409));
await test('Venta ganada bloquea la evaluación técnica', async () => {
  const r = await api(`/api/requests/${id}/followup`, 'PUT', { ...review, note: 'Intento de cambiar la evaluación después de ganar.', revision: reviewRevision });
  assert.equal(r.status, 409);
  assert.equal((await (await api(`/api/requests/${id}/followup`)).json()).review.note, review.note);
});
await test('Cada etapa queda en el historial', async () => { const { events } = await (await api(`/api/requests/${id}/followup`)).json(); assert.equal(events.filter(e => e.kind === 'Venta').length, 3); });
await test('Pérdida exige motivo', async () => {
  const other = `/api/requests/${await request()}/deal`;
  assert.equal((await api(other, 'PUT', { stage: 'Perdida', lostReason: '', revision: null })).status, 400);
  assert.equal((await api(other, 'PUT', { stage: 'Perdida', lostReason: 'Cliente desistió', revision: null })).status, 200);
  // Venta perdida: la evaluación técnica también queda solo como lectura.
  assert.equal((await api(other.replace('/deal', '/followup'), 'PUT', { ...review, revision: null })).status, 409);
  assert.equal((await (await api(other)).json()).sampleSent, false);
});
await test('Tablero suma la venta y el cliente', async () => {
  const s = await (await api('/api/sales')).json();
  const client = s.clients.find(c => c.company === `DEMO VENTAS ${run}`);
  assert.deepEqual([client.requests, client.sales, client.cents], [2, 1, 59148]);
  assert.equal(s.funnel.reduce((n, f) => n + f.count, 0), s.total);
  assert.equal(s.byMonth.reduce((n, m) => n + m.cents, 0), s.wonCents);
});
await test('Estado de la venta consultable', async () => assert.equal((await get()).deal.stage, 'Ganada'));
console.log(`${passed} aprobadas, ${failed} fallidas`);
process.exit(failed ? 1 : 0);
