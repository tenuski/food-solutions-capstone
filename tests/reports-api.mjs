import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const base='http://localhost:5173';
let cookie='';
const results=[];
async function get(query='',auth=true) { return fetch(base+'/api/reports'+query,{headers:auth?{Cookie:cookie}:{}}); }
async function test(name,fn) {await fn(); results.push({name,passed:true}); console.log('PASS '+name);}
try {
  await test('Reporte protegido sin sesión',async()=>assert.equal((await get('',false)).status,401));
  const password=readFileSync('.dev.vars','utf8').match(/^LOCAL_ADMIN_PASSWORD=(.+)$/m)[1].trim();
  const login=await fetch(base+'/api/admin/session',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({password})});
  assert.equal(login.status,200); cookie=login.headers.get('set-cookie').split(';')[0];
  for(const query of ['?from=2026-02-30','?from=2026-11-07&to=2026-01-01','?status=Vendida','?application=Inexistente']) await test('Filtros inválidos '+query,async()=>assert.equal((await get(query)).status,400));
  const response=await get(); assert.equal(response.status,200); const report=await response.json();
  await test('Totales consistentes en todas las agrupaciones',async()=>{for(const key of ['byStatus','byApplication','byMonth']) assert.equal(report[key].reduce((sum,g)=>sum+g.count,0),report.total); assert(report.companies<=report.total); assert(report.byFlavor.length<=10);});
  await test('Filtros de estado y aplicación',async()=>{const r=await (await get('?status=Nueva&application=Bebidas')).json(); assert(r.byStatus.every(g=>g.label==='Nueva')); assert(r.byApplication.every(g=>g.label==='Bebidas')); assert(r.total<=report.total);});
  await test('Periodo vacío devuelve ceros y grupos vacíos',async()=>{const r=await (await get('?from=2099-01-01&to=2099-01-31')).json(); assert.equal(r.total,0); assert.equal(r.companies,0); assert.deepEqual(r.byMonth,[]);});
  await test('Fecha final incluye registros de todo el día',async()=>{if(!report.byMonth.length)return; const month=report.byMonth[0].label; const [year,m]=month.split('-').map(Number);const end=new Date(Date.UTC(year,m,0)).toISOString().slice(0,10); const r=await (await get('?from='+month+'-01&to='+end)).json(); assert.equal(r.total,report.byMonth[0].count);});
  await test('Reporte no expone contactos ni correos',async()=>{assert(!JSON.stringify(report).includes('"email"'));assert(!JSON.stringify(report).includes('"payload"'));});
} finally {
  if(cookie)await fetch(base+'/api/admin/session',{method:'DELETE',headers:{Origin:base,Cookie:cookie}});
  mkdirSync('outputs/verification/reports',{recursive:true});
  writeFileSync('outputs/verification/reports/api-results.json',JSON.stringify({executedAt:new Date().toISOString(),results},null,2));
}
