import { contentUpdateSchema, defaultContent, type SiteContent } from "@/lib/site-content";
import { authorize, body, database, json, sameOrigin } from "@/lib/local-server";

export async function GET() {
  try {
    const row = await database().prepare("SELECT payload,revision FROM site_content WHERE id='main'").first<{ payload: string; revision: string }>();
    return json({ content: row ? JSON.parse(row.payload) as SiteContent : defaultContent, revision: row?.revision ?? null });
  } catch { return json({ error: "No se pudo cargar el contenido publicado." }, 503); }
}
export async function PUT(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  try {
    const access = await authorize(request, "editSite");
    if (access.error) return access.error;
    let input: unknown;
    try { input = await body(request); } catch { return json({ error: "Formato no válido." }, 400); }
    const parsed = contentUpdateSchema.safeParse(input);
    if (!parsed.success) return json({ error: "Revise la longitud y los campos del contenido." }, 400);
    const { content, revision } = parsed.data;
    const nextRevision = crypto.randomUUID();
    const values = [JSON.stringify(content), nextRevision, new Date().toISOString()];
    const result = revision === null
      ? await database().prepare("INSERT OR IGNORE INTO site_content (id,payload,revision,updated_at) VALUES ('main',?,?,?)").bind(...values).run()
      : await database().prepare("UPDATE site_content SET payload=?,revision=?,updated_at=? WHERE id='main' AND revision=?").bind(...values, revision).run();
    if (!result.meta.changes) return json({ error: "Otra sesión modificó el contenido. Recargue y compare antes de guardar." }, 409);
    return json({ content, revision: nextRevision });
  } catch { return json({ error: "No se pudo guardar el contenido. Su borrador se conserva." }, 503); }
}
