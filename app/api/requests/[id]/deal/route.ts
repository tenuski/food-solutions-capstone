import { authenticated, authorize, body, database, json, sameOrigin } from "@/lib/local-server";
import { amounts, dealSchema, transitions, type Deal } from "@/lib/sales";

type Context = { params: Promise<{ id: string }> };
const select = "SELECT stage,product,quantity_kg AS quantityKg,unit_price_cents AS unitPriceCents,total_cents AS totalCents,lost_reason AS lostReason,quoted_at AS quotedAt,closed_at AS closedAt,revision,updated_at AS updatedAt FROM deals WHERE request_id=?";
const read = (id: string) => database().prepare(select).bind(id).first<Deal>();

export async function GET(request: Request, context: Context) {
  try {
    if (!await authenticated(request)) return json({ error: "Acceso no autorizado." }, 401);
    const { id } = await context.params;
    const review = await database().prepare("SELECT outcome FROM request_reviews WHERE request_id=?").bind(id).first<{ outcome: string }>();
    // Lets the screen show how far a lost sale got (a sale can be lost before or after the sample).
    const sample = await database().prepare("SELECT 1 AS sent FROM request_events WHERE request_id=? AND kind='Venta' AND detail LIKE 'Muestra enviada%' LIMIT 1").bind(id).first();
    return json({ deal: await read(id), sampleApproved: review?.outcome === "Preparar muestra", sampleSent: !!sample });
  } catch { return json({ error: "No se pudo consultar la venta." }, 503); }
}
export async function PUT(request: Request, context: Context) {
  if (!sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  try {
    const access = await authorize(request, "manageSales");
    if (access.error) return access.error;
    let input: unknown;
    try { input = await body(request); } catch { return json({ error: "Formato no válido." }, 400); }
    const parsed = dealSchema.safeParse(input);
    if (!parsed.success) return json({ error: "Revise los datos: producto, cantidad y precio mayores que cero (máximo 2 decimales), o un motivo de 5 o más caracteres." }, 400);
    const data = parsed.data;
    const { id } = await context.params;
    if (!await database().prepare("SELECT id FROM requests WHERE id=?").bind(id).first()) return json({ error: "Solicitud no encontrada." }, 404);
    const current = await read(id);
    if ((current?.revision ?? null) !== data.revision) return json({ error: "La venta cambió en otra sesión. Recargue antes de guardar." }, 409);
    if (!transitions[current?.stage ?? "Sin muestra"].includes(data.stage)) return json({ error: "Ese cambio de etapa no está permitido." }, 409);
    if (data.stage === "Cotizada" && current?.stage === "Cotizada" && current.product === data.product && Math.round(current.quantityKg * 100) === Math.round(data.quantityKg * 100) && current.unitPriceCents === Math.round(data.unitPrice * 100))
      return json({ error: "La cotización no tiene cambios. Modifique el producto, la cantidad o el precio." }, 409);
    if (data.stage === "Muestra enviada") {
      const review = await database().prepare("SELECT outcome FROM request_reviews WHERE request_id=?").bind(id).first<{ outcome: string }>();
      if (review?.outcome !== "Preparar muestra") return json({ error: "El área técnica debe aprobar primero con la decisión Preparar muestra." }, 409);
    }
    const now = new Date().toISOString();
    const next = crypto.randomUUID();
    let product = current?.product ?? "", quantity = current?.quantityKg ?? 0, price = current?.unitPriceCents ?? 0, total = current?.totalCents ?? 0;
    let quotedAt = current?.quotedAt ?? null;
    if (data.stage === "Cotizada") {
      product = data.product; quantity = data.quantityKg; price = Math.round(data.unitPrice * 100);
      total = amounts(quantity, price).total; quotedAt = now;
    }
    const lostReason = data.stage === "Perdida" ? data.lostReason : "";
    const closedAt = data.stage === "Ganada" || data.stage === "Perdida" ? now : null;
    const values = [data.stage, product, quantity, price, total, lostReason, quotedAt, closedAt, next, now];
    const write = current === null
      ? database().prepare("INSERT OR IGNORE INTO deals (stage,product,quantity_kg,unit_price_cents,total_cents,lost_reason,quoted_at,closed_at,revision,updated_at,request_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)").bind(...values, id)
      : database().prepare("UPDATE deals SET stage=?,product=?,quantity_kg=?,unit_price_cents=?,total_cents=?,lost_reason=?,quoted_at=?,closed_at=?,revision=?,updated_at=? WHERE request_id=? AND revision=?").bind(...values, id, current.revision);
    const detail = data.stage + (data.stage === "Cotizada" || data.stage === "Ganada" ? ` · total con IGV S/ ${(total / 100).toFixed(2)}` : data.stage === "Perdida" ? ` · ${lostReason}` : "") + ` · ${access.user.name}`;
    // The history entry is written only if this exact revision was accepted.
    const statements = [write, database().prepare("INSERT INTO request_events (id,request_id,kind,detail,created_at) SELECT ?,?,'Venta',?,? WHERE EXISTS (SELECT 1 FROM deals WHERE request_id=? AND revision=?)").bind(crypto.randomUUID(), id, detail, now, id, next)];
    // A client who received a sample has necessarily been contacted.
    if (data.stage === "Muestra enviada") statements.push(database().prepare("UPDATE requests SET status='Contactada',updated_at=? WHERE id=? AND status<>'Contactada' AND EXISTS (SELECT 1 FROM deals WHERE request_id=? AND revision=?)").bind(now, id, id, next));
    const results = await database().batch(statements);
    if (!results[0].meta.changes) return json({ error: "La venta cambió en otra sesión. Recargue antes de guardar." }, 409);
    return json({ deal: await read(id) });
  } catch { return json({ error: "No se pudo guardar la venta." }, 503); }
}
