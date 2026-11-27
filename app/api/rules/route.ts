import { ruleSchema } from "@/lib/compat";
import { authenticated, authorize, body, database, json, sameOrigin } from "@/lib/local-server";

export async function GET(request: Request) {
  try {
    if (!await authenticated(request)) return json({ error: "Acceso no autorizado." }, 401);
    const result = await database().prepare("SELECT id,application,keyword,ph_min AS phMin,ph_max AS phMax,verdict,explanation,validated_by AS validatedBy FROM compat_rules ORDER BY application,keyword").all();
    return json({ rules: result.results });
  } catch { return json({ error: "No se pudieron consultar las reglas." }, 503); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  try {
    const access = await authorize(request, "editRules");
    if (access.error) return access.error;
    const parsed = ruleSchema.safeParse(await body(request));
    if (!parsed.success) return json({ error: "Revise la regla: sabor, rango de pH y explicación de 10 a 500 caracteres." }, 400);
    const r = parsed.data;
    const id = crypto.randomUUID();
    await database().prepare("INSERT INTO compat_rules (id,application,keyword,ph_min,ph_max,verdict,explanation,validated_by,updated_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(id, r.application, r.keyword, r.phMin, r.phMax, r.verdict, r.explanation, r.validatedBy, new Date().toISOString()).run();
    return json({ id }, 201);
  } catch { return json({ error: "No se pudo guardar la regla." }, 503); }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  try {
    const access = await authorize(request, "editRules");
    if (access.error) return access.error;
    const result = await database().prepare("DELETE FROM compat_rules WHERE id=?").bind(new URL(request.url).searchParams.get("id") ?? "").run();
    return result.meta.changes ? json({ ok: true }) : json({ error: "Regla no encontrada." }, 404);
  } catch { return json({ error: "No se pudo eliminar la regla." }, 503); }
}
