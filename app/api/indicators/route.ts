import { indicators, type IndicatorRow } from "@/lib/indicators";
import { authenticated, database, json } from "@/lib/local-server";

export async function GET(request: Request) {
  try {
    if (!await authenticated(request)) return json({ error: "Acceso no autorizado." }, 401);
    const result = await database().prepare("SELECT r.id,r.status,r.payload,r.created_at,MIN(e.created_at) AS first_action FROM requests r LEFT JOIN request_events e ON e.request_id=r.id WHERE json_valid(r.payload) GROUP BY r.id").all<IndicatorRow>();
    return json({ generatedAt: new Date().toISOString(), ...indicators(result.results) });
  } catch { return json({ error: "No se pudieron calcular los indicadores." }, 503); }
}
