import { statuses } from "@/lib/brief";
import { authorize, body, database, json, sameOrigin } from "@/lib/local-server";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  try {
    const access = await authorize(request, "changeStatus");
    if (access.error) return access.error;
    const input = await body(request);
    if (!statuses.includes(input.status)) return json({ error: "Estado no válido." }, 400);
    const { id } = await context.params;
    const now = new Date().toISOString();
    const result = await database().batch([
      database().prepare("INSERT INTO request_events (id,request_id,kind,detail,created_at) SELECT ?,id,'Estado',status || ' → ' || ?,? FROM requests WHERE id=? AND status<>?").bind(crypto.randomUUID(), input.status, now, id, input.status),
      database().prepare("UPDATE requests SET status=?,updated_at=? WHERE id=?").bind(input.status, now, id),
    ]);
    return result[1].meta.changes ? json({ ok: true }) : json({ error: "Solicitud no encontrada." }, 404);
  } catch { return json({ error: "No se pudo actualizar el estado." }, 503); }
}
