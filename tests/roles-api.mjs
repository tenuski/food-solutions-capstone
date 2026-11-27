import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const base = 'http://localhost:5173';
const run = randomUUID().slice(0, 8);
let passed = 0, failed = 0;
async function test(description, action) {
  try { await action(); passed++; console.log('APROBADO', description); }
  catch (e) { failed++; console.log('FALLIDO', description, e.message); }
}
const api = (route, method = 'GET', body, cookie) => fetch(base + route, { method, headers: { 'Content-Type': 'application/json', Origin: base, ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
async function login(password, username = '') {
  const r = await api('/api/admin/session', 'POST', { username, password });
  assert.equal(r.status, 200);
  return r.headers.get('set-cookie').split(';')[0];
}
const admin = await login(readFileSync('.dev.vars', 'utf8').match(/^LOCAL_ADMIN_PASSWORD=(.+)$/m)[1].trim());
const password = randomUUID();
const sessions = {};
for (const role of ['comercial', 'tecnico']) {
  await test(`Administrador crea cuenta ${role}`, async () => {
    assert.equal((await api('/api/users', 'POST', { username: `${role}-${run}`, name: `Demo ${role}`, role, password }, admin)).status, 201);
    sessions[role] = await login(password, `${role}-${run}`);
  });
}
const { comercial, tecnico } = sessions;
await test('Usuario duplicado rechazado', async () => assert.equal((await api('/api/users', 'POST', { username: `comercial-${run}`, name: 'Otro', role: 'comercial', password }, admin)).status, 409));
await test('Contraseña de usuario incorrecta rechazada', async () => assert.equal((await api('/api/admin/session', 'POST', { username: `comercial-${run}`, password: 'incorrecta-123' })).status, 401));
await test('Comercial no edita catálogo ni textos', async () => { for (const route of ['/api/catalog', '/api/content']) assert.equal((await api(route, 'PUT', {}, comercial)).status, 403); });
await test('Comercial no administra usuarios', async () => assert.equal((await api('/api/users', 'GET', null, comercial)).status, 403));
const id = randomUUID();
await api('/api/requests', 'POST', { requestId: id, application: 'Bebidas', flavor: 'Limón DEMO', stage: 'Idea inicial', company: 'DEMO ROLES', name: 'Prueba', email: 'demo@example.test', product: 'Bebida demo', ph: '3.2', process: '', restrictions: '', consent: true });
const review = { reviewer: 'Nombre inventado', outcome: 'Preparar muestra', note: 'Nota de demostración para la prueba.', revision: null };
await test('Técnico no cambia estado', async () => assert.equal((await api(`/api/requests/${id}`, 'PATCH', { status: 'En revisión' }, tecnico)).status, 403));
await test('Comercial cambia estado', async () => assert.equal((await api(`/api/requests/${id}`, 'PATCH', { status: 'En revisión' }, comercial)).status, 200));
await test('Comercial no evalúa', async () => assert.equal((await api(`/api/requests/${id}/followup`, 'PUT', review, comercial)).status, 403));
await test('Evaluación firmada con el nombre de la cuenta', async () => {
  const r = await api(`/api/requests/${id}/followup`, 'PUT', review, tecnico);
  assert.equal(r.status, 200); assert.equal((await r.json()).review.reviewer, 'Demo tecnico');
});
const rule = { application: 'Bebidas', keyword: `demo${run}`, phMin: 3, phMax: 4, verdict: 'Favorable', explanation: 'Regla de prueba automatizada.', validatedBy: '' };
let ruleId;
await test('Comercial no edita reglas', async () => assert.equal((await api('/api/rules', 'POST', rule, comercial)).status, 403));
await test('Rango de pH invertido rechazado', async () => assert.equal((await api('/api/rules', 'POST', { ...rule, phMin: 5 }, tecnico)).status, 400));
await test('Técnico crea y elimina una regla', async () => {
  const r = await api('/api/rules', 'POST', rule, tecnico); assert.equal(r.status, 201); ruleId = (await r.json()).id;
  assert.equal((await api(`/api/rules?id=${ruleId}`, 'DELETE', null, tecnico)).status, 200);
});
await test('Indicadores exigen sesión', async () => assert.equal((await api('/api/indicators')).status, 401));
await test('Indicadores calculados', async () => { const d = await (await api('/api/indicators', 'GET', null, comercial)).json(); assert(d.total >= 1 && d.attended >= 1); });
await test('Cuenta desactivada pierde el acceso', async () => {
  const { users } = await (await api('/api/users', 'GET', null, admin)).json();
  for (const u of users.filter(u => u.username.endsWith(run))) assert.equal((await api('/api/users', 'PATCH', { id: u.id, active: false }, admin)).status, 200);
  assert.equal((await api('/api/requests', 'GET', null, comercial)).status, 401);
});
console.log(`${passed} aprobadas, ${failed} fallidas`);
process.exit(failed ? 1 : 0);
