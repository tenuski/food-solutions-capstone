// Prueba sin servidor: node tests/pdf-docs.cjs
// Genera la cotización y la ficha en PDF y revisa tamaño A4, numeración y textos difíciles.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { PDFDocument } = require('pdf-lib');

const cache = {};
function load(file) {
  if (cache[file]) return cache[file];
  const filename = path.resolve(__dirname, '../lib', file + '.ts');
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  cache[file] = mod.exports;
  new Function('require', 'module', 'exports', compiled)(id => id.startsWith('./') ? load(id.slice(2)) : require(id), mod, mod.exports);
  return mod.exports;
}
const { quotePdf, sheetPdf, quoteNumber } = load('pdf-docs');
const logo = fs.readFileSync(path.resolve(__dirname, '../public/assets/food-solutions-logo.png'));
const id = '00000000-0000-4000-8000-000000000111';
const long = 'Texto largo con tildes (áéíóú), eñes (Ñuñoa, Cañete), signos ¿¡ y símbolos ≈ → ✓ 😀 que no deben romper el PDF. '.repeat(12);
const client = { company: 'Panificadora Señorial de Ñuñoa S.A.C.', name: 'María José Núñez', email: 'maria.jose.nunez.ibanez@panificadorasenorialdenunoaycanete.example', application: 'Panificación' };

(async () => {
  let passed = 0;
  const ok = (description, fn) => { fn(); passed++; console.log('APROBADO', description); };
  ok('Número de cotización a partir de la referencia', () => assert.equal(quoteNumber(id), 'COT-000111'));
  const quote = await PDFDocument.load(await quotePdf({ id, client, deal: { product: long.slice(0, 400), quantityKg: 1250.5, unitPriceCents: 4750, quotedAt: '2026-11-20T15:00:00.000Z' }, issuer: 'Pamela Vílchez', logo }));
  ok('Cotización en A4', () => { const p = quote.getPage(0); assert.equal(Math.round(p.getWidth()), 595); assert.equal(Math.round(p.getHeight()), 842); });
  ok('Cotización con título y autor', () => { assert.equal(quote.getTitle(), 'Cotización COT-000111'); assert.equal(quote.getAuthor(), 'Pamela Vílchez'); });
  const brief = { ...client, flavor: 'Dulce de leche', stage: 'Pruebas piloto', product: long, ph: '6.2', process: 'Línea 1\nLínea 2', restrictions: long, orientationText: long, consent: true };
  const sheet = await PDFDocument.load(await sheetPdf({ id, brief, status: 'Contactada', createdAt: '2026-11-18T14:00:00.000Z', review: { reviewer: 'Mariela Ccahuana', outcome: 'Preparar muestra', note: long, updated_at: '2026-11-21T10:00:00.000Z' }, issuer: 'Equipo', logo }));
  ok('Ficha con textos largos pasa a varias páginas A4', () => { assert(sheet.getPageCount() >= 2); for (const p of sheet.getPages()) assert.equal(Math.round(p.getHeight()), 842); });
  ok('Ficha titulada con la referencia corta', () => assert.equal(sheet.getTitle(), 'Ficha de solicitud SOL-000111'));
  const noReview = await PDFDocument.load(await sheetPdf({ id, brief: { ...brief, product: 'Yogur', restrictions: '', orientationText: undefined }, status: 'Nueva', createdAt: '2026-11-18T14:00:00.000Z', review: null, issuer: 'Equipo', logo: null }));
  ok('Ficha sin evaluación ni logo también se genera', () => assert.equal(noReview.getPageCount(), 1));
  console.log(`${passed} aprobadas, 0 fallidas`);
})().catch(e => { console.log('FALLIDO', e.message); process.exit(1); });
