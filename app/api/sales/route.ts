import { authenticated, database, json } from "@/lib/local-server";
import { salesSummary, type SalesRow } from "@/lib/sales";

export async function GET(request: Request) {
  try {
    if (!await authenticated(request)) return json({ error: "Acceso no autorizado." }, 401);
    const result = await database().prepare("SELECT r.id, json_extract(r.payload,'$.company') AS company, json_extract(r.payload,'$.flavor') AS flavor, json_extract(r.payload,'$.application') AS application, d.stage, d.total_cents AS totalCents, d.lost_reason AS lostReason, d.closed_at AS closedAt, r.created_at AS createdAt FROM requests r LEFT JOIN deals d ON d.request_id=r.id WHERE json_valid(r.payload)").all<SalesRow>();
    return json({ generatedAt: new Date().toISOString(), ...salesSummary(result.results) });
  } catch { return json({ error: "No se pudo generar el tablero de ventas." }, 503); }
}
