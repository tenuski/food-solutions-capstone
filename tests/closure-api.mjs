import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
const base = 'http://localhost:5173';
const runId = randomUUID();
const directory = `outputs/acceptance/closure-${runId}`;
mkdirSync(directory, { recursive: true });
const results = [];
let cookie = '', original, restoreRevision;
async function api(route, method='GET', value, auth=true, origin=base) {
  return fetch(base+route, { method, headers: { Origin:origin, 'Content-Type':'application/json', ...(auth && cookie ? { Cookie:cookie } : {}) }, ...(value === undefined ? {} : { body:JSON.stringify(value) }), signal:AbortSignal.timeout(20000) });
}
async function test(name, fn) { try { await fn(); results.push({name,passed:true}); console.log('PASS '+name); } catch(e) { results.push({name,passed:false,error:e.message}); throw e; } }
const id = randomUUID();
try {
  await test('Contenido público y esquema inicial', async()=> {const r=await api('/api/content'); assert.equal(r.status,200); original=await r.json(); assert.equal(Object.keys(original.content.guidance).length,4); });
  await test('Contenido anónimo protegido',async()=>assert.equal((await api('/api/content','PUT',{},false)).status,401));
  await test('Historial anónimo protegido',async()=>assert.equal((await api(`/api/requests/${id}/followup`,'GET',undefined,false)).status,401));
  const password=readFileSync('.dev.vars','utf8').match(/^LOCAL_ADMIN_PASSWORD=(.+)$/m)[1].trim();
  const login=await api('/api/admin/session','POST',{password}); assert.equal(login.status,200); cookie=login.headers.get('set-cookie').split(';')[0];
  await test('Contenido rechaza origen externo',async()=>assert.equal((await api('/api/content','PUT',{},true,'https://other.example')).status,403));
  await test('Contenido rechaza campos vacíos',async()=>assert.equal((await api('/api/content','PUT',{...original,content:{...original.content,heroTitle:''}})).status,400));
  const modified={...original.content,heroTitle:'DEMO QA contenido temporal '+runId.slice(0,8)};
  await test('Publicación persistente de contenido',async()=>{ const r=await api('/api/content','PUT',{content:modified,revision:original.revision}); assert.equal(r.status,200); restoreRevision=(await r.json()).revision; assert.deepEqual((await (await api('/api/content')).json()).content,modified); });
  await test('Contenido rechaza revisión obsoleta',async()=>assert.equal((await api('/api/content','PUT',original)).status,409));
  const brief={application:'Bebidas',flavor:'Limon DEMO',stage:'Pruebas piloto',company:'DEMO QA CIERRE '+runId,name:'Contacto DEMO',email:'qa@example.test',product:'Bebida de prueba',ph:'3.5',process:'Pasteurizacion de prueba',restrictions:'Sin datos reales',consent:true,requestId:id};
  brief.orientationText='Orientación preliminar DEMO: requiere evaluación del equipo técnico.';
  await test('Solicitud para seguimiento registrada',async()=>assert.equal((await api('/api/requests','POST',brief)).status,201));
  await test('Solicitud conserva orientación mostrada',async()=>{const data=await (await api('/api/requests')).json(); const saved=data.requests.find(row=>row.id===id); assert.equal(JSON.parse(saved.payload).orientationText,brief.orientationText);});
  await test('Historial inicial vacío',async()=> {const r=await api(`/api/requests/${id}/followup`); assert.equal(r.status,200); assert.deepEqual(await r.json(),{review:null,events:[]}); });
  await test('Seguimiento rechaza origen externo',async()=>assert.equal((await api(`/api/requests/${id}/followup`,'PUT',{},true,'https://other.example')).status,403));
  await test('Seguimiento valida responsable y nota',async()=>assert.equal((await api(`/api/requests/${id}/followup`,'PUT',{reviewer:'',outcome:'No continuar',note:'x',revision:null})).status,400));
  await test('Solicitud inexistente no admite seguimiento',async()=>assert.equal((await api(`/api/requests/${randomUUID()}/followup`)).status,404));
  await test('Cambiar estado crea historial',async()=> { assert.equal((await api(`/api/requests/${id}`,'PATCH',{status:'En revisión'})).status,200); const d=await (await api(`/api/requests/${id}/followup`)).json(); assert.equal(d.events.length,1); assert.equal(d.events[0].detail,'Nueva → En revisión'); });
  await test('Repetir estado no duplica historial',async()=> { await api(`/api/requests/${id}`,'PATCH',{status:'En revisión'}); assert.equal((await (await api(`/api/requests/${id}/followup`)).json()).events.length,1); });
  const review={reviewer:'Responsable DEMO QA',outcome:'Solicitar información',note:'Datos de demostracion: confirmar el proceso antes de preparar una muestra.',revision:null};
  let revision;
  await test('Evaluación persistente con evento atómico',async()=>{ const r=await api(`/api/requests/${id}/followup`,'PUT',review); assert.equal(r.status,200); revision=(await r.json()).review.revision; const d=await (await api(`/api/requests/${id}/followup`)).json(); assert.equal(d.review.note,review.note); assert.equal(d.events.length,2); });
  await test('Evaluación obsoleta no agrega eventos',async()=>{ assert.equal((await api(`/api/requests/${id}/followup`,'PUT',review)).status,409); assert.equal((await (await api(`/api/requests/${id}/followup`)).json()).events.length,2); });
  await test('Nueva evaluación conserva ambas versiones en historial',async()=>{assert.equal((await api(`/api/requests/${id}/followup`,'PUT',{...review,revision,note:'Segunda nota DEMO QA, pendiente de revision humana.'})).status,200); assert.equal((await (await api(`/api/requests/${id}/followup`)).json()).events.length,3); });
  await test('Aviso de privacidad accesible',async()=>assert.equal((await api('/privacidad')).status,200));
} finally {
  if(restoreRevision) { const r=await api('/api/content','PUT',{content:original.content,revision:restoreRevision}); assert.equal(r.status,200,'Restaurar contenido original'); }
  if(cookie) await api('/api/admin/session','DELETE');
  writeFileSync(directory+'/resultados.json',JSON.stringify({executedAt:new Date().toISOString(),scope:'API local, contenido e historial; no aceptacion empresarial',demoReference:id,results},null,2));
  console.log('Evidencia: '+directory);
}
