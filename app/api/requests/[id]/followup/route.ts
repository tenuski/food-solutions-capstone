import { reviewSchema } from "@/lib/followup";
import { authorize, authenticated, body, database, json, sameOrigin } from "@/lib/local-server";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  try {
    if (!await authenticated(request)) return json({ error: "Acceso no autorizado." }, 401);
    const { id } = await context.params;
    if (!await database().prepare("SELECT id FROM requests WHERE id=?").bind(id).first()) return json({ error: "Solicitud no encontrada." }, 404);
    const review = await database().prepare("SELECT reviewer,outcome,note,revision,updated_at FROM request_reviews WHERE request_id=?").bind(id).first();
    const events = await database().prepare("SELECT id,kind,detail,created_at FROM request_events WHERE request_id=? ORDER BY created_at DESC,id DESC").bind(id).all();
    return json({ review, events: events.results });
  } catch { return json({ error: "No se pudo consultar el seguimiento." }, 503); }
}
export async function PUT(request: Request, context: Context) {
  if (!sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  try {
    const access = await authorize(request, "review");
    if (access.error) return access.error;
    let input: unknown;
    try { input = await body(request); } catch { return json({ error: "Formato no válido." }, 400); }
    const parsed = reviewSchema.safeParse(input);
    if (!parsed.success) return json({ error: "Indique responsable, decisión y una nota de 10 a 3000 caracteres." }, 400);
    const { id } = await context.params;
    if (!await database().prepare("SELECT id FROM requests WHERE id=?").bind(id).first()) return json({ error: "Solicitud no encontrada." }, 404);
    // Once the sale is closed (won or lost) the technical decision that led to it is frozen.
    const deal = await database().prepare("SELECT stage FROM deals WHERE request_id=?").bind(id).first<{ stage: string }>();
    if (deal?.stage === "Ganada" || deal?.stage === "Perdida") return json({ error: "La venta ya está cerrada. La evaluación técnica queda solo como lectura." }, 409);
    const { outcome, note, revision } = parsed.data;
    // Individual accounts sign with their own name; it cannot be typed by hand.
    const reviewer = access.user.id ? access.user.name : parsed.data.reviewer;
    const saved = await database().prepare("SELECT reviewer,outcome,note,revision FROM request_reviews WHERE request_id=?").bind(id).first<{ reviewer: string; outcome: string; note: string; revision: string }>();
    if (saved && saved.revision === revision && saved.reviewer === reviewer && saved.outcome === outcome && saved.note === note)
      return json({ error: "La evaluación no tiene cambios respecto de la guardada." }, 409);
    const next = crypto.randomUUID();
    const now = new Date().toISOString();
    const update = revision === null
      ? database().prepare("INSERT OR IGNORE INTO request_reviews (request_id,reviewer,outcome,note,revision,updated_at) VALUES (?,?,?,?,?,?)").bind(id, reviewer, outcome, note, next, now)
      : database().prepare("UPDATE request_reviews SET reviewer=?,outcome=?,note=?,revision=?,updated_at=? WHERE request_id=? AND revision=?").bind(reviewer, outcome, note, next, now, id, revision);
    // The event is inserted only if this exact revision was accepted, in the same transaction.
    const results = await database().batch([update, database().prepare("INSERT INTO request_events (id,request_id,kind,detail,created_at) SELECT ?,?,'Evaluación técnica',?,? WHERE EXISTS (SELECT 1 FROM request_reviews WHERE request_id=? AND revision=?)").bind(crypto.randomUUID(), id, JSON.stringify({ reviewer, outcome, note }), now, id, next)]);
    if (!results[0].meta.changes) return json({ error: "La evaluación cambió en otra sesión. Recargue antes de guardar." }, 409);
    return json({ review: { reviewer, outcome, note, revision: next, updated_at: now } });
  } catch { return json({ error: "No se pudo guardar la evaluación." }, 503); }
}
