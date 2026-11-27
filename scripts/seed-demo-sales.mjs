// Genera datos SIMULADOS para la demostración académica.
// Empresas, personas y productos son inventados. Los correos usan el dominio reservado .example.
// Todos los ids empiezan con 00000000-0000-4000-8000-: así el panel los reconoce y muestra "Datos simulados".
// Es repetible: borra solo los registros con ese prefijo y los vuelve a crear. No toca solicitudes reales.
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import './sites-env.mjs';

const PREFIX = '00000000-0000-4000-8000-';
const NOW = Date.UTC(2026, 10, 26, 22, 0); // 26/11/2026: último día con actividad simulada

// Generador pseudoaleatorio con semilla fija: siempre produce los mismos datos.
let seed = 20260601;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = list => list[Math.floor(rand() * list.length)];
const between = (min, max) => min + rand() * (max - min);
const chance = p => rand() < p;
const H = 3600000;

const quote = v => v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replaceAll("'", "''")}'`;
const insert = (table, row) => `INSERT INTO ${table} (${Object.keys(row).join(',')}) VALUES (${Object.values(row).map(quote).join(',')});`;
const iso = ms => new Date(ms).toISOString();
const money = cents => `S/ ${(cents / 100).toFixed(2)}`;
const amounts = (kg, priceCents) => { const subtotal = Math.round(Math.round(kg * 100) * priceCents / 100); return subtotal + Math.round(subtotal * 18 / 100); };
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+(S\.A\.C\.|E\.I\.R\.L\.)$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 30);

// Empresas inventadas, agrupadas por la aplicación que suelen pedir.
const companies = {
  Bebidas: ['Néctares Qori Wayra S.A.C.', 'Bebidas Río Cañete S.A.C.', 'Refrescos Altiplano Sur E.I.R.L.', 'Aguas Saborizadas Lomas de Ica S.A.C.', 'Jugos Huerto Mochica S.A.C.', 'Bebidas Funcionales Yaku S.A.C.', 'Distribuidora Frutal Chiclayo E.I.R.L.', 'Infusiones Selva Clara S.A.C.', 'Refrescos La Ribera del Rímac S.A.C.', 'Bebidas Isotónicas Pukara S.A.C.'],
  Lácteos: ['Lácteos Pampa Alta S.A.C.', 'Yogurt Valle Sagrado E.I.R.L.', 'Industrias Lácteas Collpa S.A.C.', 'Lácteos Cerro Verde de Arequipa S.A.C.', 'Granja Santa Ofelia S.A.C.', 'Lácteos Miraflores del Mantaro E.I.R.L.', 'Cooperativa Láctea Cuatro Ríos'],
  Helados: ['Heladería Polo Andino S.A.C.', 'Helados Bahía Blanca del Sur E.I.R.L.', 'Congelados Nieve de Huaraz S.A.C.', 'Paletas Frutales Tumbes S.A.C.', 'Helados Artesanales Barranco Viejo E.I.R.L.', 'Postres Fríos La Alameda S.A.C.'],
  Panificación: ['Panificadora Santa Brígida S.A.C.', 'Galletas Trigo de Oro S.A.C.', 'Pastelería Fina Los Cedros E.I.R.L.', 'Industrias del Pan Huancaína S.A.C.', 'Panetones Estrella del Norte S.A.C.', 'Horneados Doña Clemencia E.I.R.L.', 'Kekes y Bizcochos Puerto Nuevo S.A.C.'],
};
const firstNames = ['Lucía', 'Andrés', 'Milagros', 'Renato', 'Fiorella', 'Gonzalo', 'Ximena', 'Marco', 'Daniela', 'Héctor', 'Rosa', 'Julio', 'Karina', 'Sebastián', 'Patricia', 'Óscar', 'Valeria', 'Iván', 'Carla', 'Raúl', 'Noemí', 'Álvaro', 'Gabriela', 'Edwin'];
const lastNames = ['Huamán', 'Salazar', 'Ccori', 'Benavides', 'Paucar', 'Villanueva', 'Rojas', 'Mendoza', 'Quispe', 'Arévalo', 'Tello', 'Chumpitaz', 'Llerena', 'Zevallos', 'Cárdenas', 'Ñahui', 'Palacios', 'Gutiérrez'];
const roles = ['Jefa de Investigación y Desarrollo', 'Jefe de Producción', 'Analista de Calidad', 'Coordinadora de Compras', 'Gerente de Planta', 'Especialista en Desarrollo de Productos'];

const flavors = {
  Bebidas: ['Limón', 'Naranja', 'Mandarina', 'Maracuyá', 'Mango', 'Piña', 'Manzana', 'Durazno', 'Fresa', 'Frutos rojos', 'Uva', 'Menta'],
  Lácteos: ['Fresa', 'Vainilla', 'Cacao', 'Durazno', 'Mango', 'Coco', 'Café', 'Caramelo', 'Dulce de leche', 'Arándano', 'Frutos rojos', 'Maracuyá'],
  Helados: ['Vainilla', 'Cacao', 'Fresa', 'Limón', 'Mango', 'Maracuyá', 'Coco', 'Café', 'Dulce de leche', 'Pistacho', 'Avellana', 'Menta'],
  Panificación: ['Vainilla', 'Cacao', 'Naranja', 'Limón', 'Canela', 'Almendra', 'Avellana', 'Mantequilla', 'Caramelo', 'Coco', 'Café', 'Dulce de leche'],
};
const products = {
  Bebidas: [['Néctar de fruta en botella de 1 L', 3.2, 3.9], ['Bebida rehidratante sin azúcar', 2.9, 3.6], ['Agua saborizada con gas', 3.0, 3.8], ['Refresco carbonatado en lata', 2.6, 3.4], ['Té frío listo para beber', 3.3, 4.2]],
  Lácteos: [['Yogur bebible de 1 L', 4.1, 4.6], ['Leche saborizada UHT', 6.4, 6.8], ['Yogur griego batido', 4.0, 4.5], ['Bebida láctea fermentada', 3.9, 4.4]],
  Helados: [['Helado de crema en pote de 1 L', 6.2, 6.9], ['Paleta de agua', 3.4, 4.2], ['Sorbete de fruta', 3.1, 3.9], ['Helado soft para cadena de cafeterías', 6.3, 6.8]],
  Panificación: [['Panetón de 900 g', 5.4, 6.1], ['Galleta rellena', 5.8, 6.6], ['Keke en tajadas', 6.0, 6.7], ['Relleno horneable para croissant', 4.2, 5.0]],
};
const processes = {
  Bebidas: ['Pasteurización en línea a 90 °C por 30 s y llenado en caliente', 'Llenado en frío con carbonatación posterior', 'Tratamiento UHT y envasado aséptico'],
  Lácteos: ['Fermentación a 42 °C y batido posterior', 'Tratamiento UHT a 138 °C por 4 s', 'Pasteurización lenta y adición de sabor antes del envasado'],
  Helados: ['Maduración de mezcla por 4 h a 4 °C y congelación continua', 'Mezcla pasteurizada, moldeo y congelación rápida', 'Batido en máquina soft en punto de venta'],
  Panificación: ['Horneado a 180 °C por 45 min', 'Horneado a 200 °C por 12 min en horno de túnel', 'Incorporación del sabor en la masa antes de la fermentación'],
};
const restrictions = ['Sin colorantes artificiales', 'Apto para declaración "sin gluten"', 'Debe cumplir octógonos: sin exceso de azúcar', 'Sin alérgenos de frutos secos', 'Etiqueta limpia: solo saborizantes naturales', 'Apto para vegetarianos', 'Sin conservantes añadidos'];
const projectStages = ['Idea inicial', 'Formulación', 'Pruebas piloto', 'Producto en producción'];
const reviewers = ['Mariela Ccahuana (Laboratorio)', 'Jorge Lazo (Laboratorio)', 'Sofía Bedoya (Calidad)', 'Ernesto Cuba (Desarrollo)'];
const sellers = ['Diana Montes', 'Ricardo Aliaga', 'Pamela Vílchez'];
const lostReasons = ['Precio por encima del presupuesto del cliente', 'El cliente eligió a otro proveedor', 'La muestra no alcanzó el perfil sensorial esperado', 'Proyecto postergado por el cliente', 'Plazo de entrega no compatible con su lanzamiento', 'Volumen mínimo de compra mayor al que necesita'];
const notes = {
  'Preparar muestra': f => [`Perfil de ${f.toLowerCase()} viable para la matriz indicada. Preparar muestra de 2 kg y enviarla con ficha técnica.`, `pH y proceso compatibles con la base de ${f.toLowerCase()}. Se prepara muestra para evaluación sensorial del cliente.`, `Se recomienda versión líquida hidrosoluble. Preparar dos variantes de intensidad para comparar.`],
  'Solicitar información': () => ['Falta confirmar la temperatura del tratamiento térmico. Se pidió el dato al cliente antes de formular.', 'El cliente no indicó restricciones de etiquetado. Se solicitó la información por correo.', 'Se necesita la composición general de la base para estimar la dosis del sabor.'],
  'No continuar': () => ['El perfil solicitado requiere un insumo que no está disponible en el catálogo actual.', 'La dosis estimada vuelve inviable el costo para el volumen solicitado.'],
  'Pendiente de evaluación': () => ['Ficha recibida. Se programó la revisión con el laboratorio esta semana.'],
};

// Cantidad de solicitudes por mes: crece en el semestre.
const perMonth = [[5, 13], [6, 16], [7, 19], [8, 22], [9, 26], [10, 28]];
const stmts = [
  `DELETE FROM request_events WHERE request_id LIKE '${PREFIX}%';`,
  `DELETE FROM deals WHERE request_id LIKE '${PREFIX}%';`,
  `DELETE FROM request_reviews WHERE request_id LIKE '${PREFIX}%';`,
  `DELETE FROM requests WHERE id LIKE '${PREFIX}%';`,
];
const contacts = new Map();
let n = 0;
const summary = { requests: 0, won: 0, lost: 0 };
for (const [month, count] of perMonth) {
  const days = new Date(Date.UTC(2026, month + 1, 0)).getUTCDate();
  for (let k = 0; k < count; k++) {
    n++;
    const num = String(n).padStart(12, '0');
    const id = PREFIX + num;
    const application = pick(['Bebidas', 'Bebidas', 'Lácteos', 'Lácteos', 'Helados', 'Panificación', 'Panificación']);
    const company = pick(companies[application]);
    if (!contacts.has(company)) {
      const first = pick(firstNames), last = pick(lastNames);
      contacts.set(company, { name: `${first} ${last} · ${pick(roles)}`, email: `${slug(first)}.${slug(last)}@${slug(company)}.example` });
    }
    const contact = contacts.get(company);
    const flavor = pick(flavors[application]);
    const [productName, phMin, phMax] = pick(products[application]);
    const full = chance(0.72);
    let created = Date.UTC(2026, month, 1 + Math.floor(rand() * days), 13 + Math.floor(rand() * 10), Math.floor(rand() * 60));
    if (created > NOW - 2 * H) created = NOW - between(3, 60) * H;
    const payload = { application, flavor, stage: pick(projectStages), company, name: contact.name, email: contact.email, product: `${productName} sabor ${flavor.toLowerCase()}`, process: full || chance(0.5) ? pick(processes[application]) : '', ph: full || chance(0.4) ? between(phMin, phMax).toFixed(1) : '', restrictions: full ? pick(restrictions) : '', consent: true };
    const events = [];
    let status = 'Nueva', t = created, eventNo = 0;
    const event = (kind, detail, at) => { events.push({ id: `sim-${num}-${++eventNo}`, request_id: id, kind, detail, created_at: iso(at) }); };
    const age = (NOW - created) / H;
    // Las más recientes siguen nuevas; algunas quedan sin atender más de 12 h.
    const untouched = age < 20 ? chance(0.7) : age < 96 ? chance(0.25) : chance(0.02);
    let review = null, deal = null;
    if (!untouched) {
      t += between(0.6, 1) * (chance(0.7) ? between(1, 8) : between(8, 30)) * H;
      event('Estado', 'Nueva → En revisión', t); status = 'En revisión';
      const outcome = age < 48 ? pick(['Pendiente de evaluación', 'Solicitar información', 'Preparar muestra']) : pick(['Preparar muestra', 'Preparar muestra', 'Preparar muestra', 'Preparar muestra', 'Preparar muestra', 'Solicitar información', 'Solicitar información', 'No continuar', 'Pendiente de evaluación']);
      t += between(4, 40) * H;
      if (t < NOW) {
        const reviewer = pick(reviewers), note = pick(notes[outcome](flavor));
        event('Evaluación técnica', JSON.stringify({ reviewer, outcome, note }), t);
        review = { request_id: id, reviewer, outcome, note, revision: `00000000-0000-4000-9000-${num}`, updated_at: iso(t) };
        if (outcome === 'Solicitar información' || outcome === 'No continuar') {
          const at = t + between(2, 20) * H;
          if (at < NOW) { event('Estado', 'En revisión → Contactada', at); status = 'Contactada'; t = at; }
        }
        if (outcome === 'Preparar muestra') {
          const seller = pick(sellers);
          deal = { request_id: id, stage: '', product: '', quantity_kg: 0, unit_price_cents: 0, total_cents: 0, lost_reason: '', quoted_at: null, closed_at: null, revision: `00000000-0000-4000-a000-${num}`, updated_at: '' };
          const step = (stage, at, extra = '') => { deal.stage = stage; deal.updated_at = iso(at); event('Venta', `${stage}${extra} · ${seller}`, at); t = at; };
          let at = t + between(2, 6) * 24 * H;
          if (at < NOW) {
            step('Muestra enviada', at); status = 'Contactada';
            at = t + between(4, 14) * 24 * H;
            if (chance(0.12) && at < NOW) { const reason = pick(lostReasons); deal.lost_reason = reason; deal.closed_at = iso(at); step('Perdida', at, ` · ${reason}`); summary.lost++; }
            else if (at < NOW) {
              const kg = pick([25, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400]);
              const price = Math.round(between(38, 125)) * 100 + pick([0, 50]);
              Object.assign(deal, { product: `Saborizante natural de ${flavor.toLowerCase()} ${pick(['líquido hidrosoluble', 'en polvo', 'emulsionado', 'termoestable'])}`, quantity_kg: kg, unit_price_cents: price, total_cents: amounts(kg, price), quoted_at: iso(at) });
              step('Cotizada', at, ` · total con IGV ${money(deal.total_cents)}`);
              at = t + between(5, 25) * 24 * H;
              if (at < NOW && chance(0.82)) {
                if (chance(0.68)) { deal.closed_at = iso(at); step('Ganada', at, ` · total con IGV ${money(deal.total_cents)}`); summary.won++; }
                else { const reason = pick(lostReasons); deal.lost_reason = reason; deal.closed_at = iso(at); step('Perdida', at, ` · ${reason}`); summary.lost++; }
              }
            }
          } else deal = null;
        }
      }
    }
    const updated = events.length ? events[events.length - 1].created_at : iso(created);
    stmts.push(insert('requests', { id, payload: JSON.stringify(payload), status, created_at: iso(created), updated_at: updated }));
    if (review) stmts.push(insert('request_reviews', review));
    if (deal) stmts.push(insert('deals', deal));
    for (const e of events) stmts.push(insert('request_events', e));
    summary.requests++;
  }
}
mkdirSync('outputs', { recursive: true });
writeFileSync('outputs/seed-demo-sales.sql', stmts.join('\n'));
const run = spawnSync(process.execPath, ['--import', './scripts/sites-env.mjs', './node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', '--local', '--config', 'dist/server/wrangler.json', '--persist-to', '.wrangler/state', '--file', 'outputs/seed-demo-sales.sql'], { stdio: ['inherit', 'ignore', 'inherit'] });
if (run.status !== 0) process.exit(run.status ?? 1);
console.log(`Datos simulados cargados: ${summary.requests} solicitudes, ${summary.won} ventas ganadas, ${summary.lost} perdidas.`);
