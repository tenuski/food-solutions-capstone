import { authenticated, database, json } from "@/lib/local-server";
import { reportFiltersSchema } from "@/lib/reports";

export async function GET(request: Request) {
  try {
    if (!await authenticated(request)) return json({error:"Acceso no autorizado."},401);
    const parsed = reportFiltersSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success) return json({error:parsed.error.issues[0].message},400);
    const filters = parsed.data;
    const conditions = ["json_valid(payload)"];
    const params: string[] = [];
    if (filters.from) { conditions.push("created_at >= ?"); params.push(filters.from + "T00:00:00.000Z"); }
    if (filters.to) { conditions.push("created_at <= ?"); params.push(filters.to + "T23:59:59.999Z"); }
    if (filters.application) { conditions.push("json_extract(payload,'$.application') = ?"); params.push(filters.application); }
    if (filters.status) { conditions.push("status = ?"); params.push(filters.status); }
    const where = " FROM requests WHERE " + conditions.join(" AND ");
    const group = (expression: string, suffix = "ORDER BY count DESC, label ASC") => `SELECT ${expression} AS label, COUNT(*) AS count${where} GROUP BY label ${suffix}`;
    const queries = [
      "SELECT COUNT(*) AS total, COUNT(DISTINCT lower(trim(json_extract(payload,'$.company')))) AS companies" + where,
      group("status"), group("json_extract(payload,'$.application')"),
      group("substr(created_at,1,7)", "ORDER BY label ASC"), group("trim(json_extract(payload,'$.flavor'))", "ORDER BY count DESC, label ASC LIMIT 10"),
    ];
    const data = await database().batch(queries.map(q => database().prepare(q).bind(...params)));
    const totals = data[0].results[0] as { total: number; companies: number };
    return json({generatedAt:new Date().toISOString(),filters,...totals,byStatus:data[1].results,byApplication:data[2].results,byMonth:data[3].results,byFlavor:data[4].results});
  } catch { return json({error:"No se pudo generar el reporte. Intente nuevamente."},503); }
}
