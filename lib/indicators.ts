import { isSimulated } from "./sales";

export type IndicatorRow = { id?: string; status: string; payload: string; created_at: string; first_action: string | null };

export function indicators(rows: IndicatorRow[], now = Date.now()) {
  const hours = (from: string, to: number) => (to - Date.parse(from)) / 3600000;
  const attended = rows.filter(r => r.first_action);
  const times = attended.map(r => hours(r.created_at, Date.parse(r.first_action!)));
  const briefs = rows.map(r => JSON.parse(r.payload) as Record<string, unknown>);
  const complete = briefs.filter(b => [b.ph, b.process, b.restrictions].every(v => typeof v === "string" && v.trim()));
  const percent = (part: number) => rows.length ? Math.round(part * 1000 / rows.length) / 10 : null;
  const count = (keys: string[]) => { const map = new Map<string, number>(); for (const k of keys) map.set(k, (map.get(k) ?? 0) + 1); return [...map]; };
  const months = new Map<string, { month: string; received: number; attended: number }>();
  for (const r of rows) {
    const month = r.created_at.slice(0, 7);
    const entry = months.get(month) ?? { month, received: 0, attended: 0 };
    entry.received++; if (r.first_action) entry.attended++;
    months.set(month, entry);
  }
  const buckets = [["Menos de 4 h", 4], ["De 4 a 12 h", 12], ["De 12 a 24 h", 24], ["Más de 24 h", Infinity]] as const;
  return {
    total: rows.length,
    attended: attended.length,
    attendedPercent: percent(attended.length),
    averageResponseHours: times.length ? Math.round(times.reduce((a, b) => a + b, 0) * 10 / times.length) / 10 : null,
    completePercent: percent(complete.length),
    overdue: rows.filter(r => !r.first_action && r.status === "Nueva" && hours(r.created_at, now) > 12).length,
    byMonth: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)),
    byApplication: count(briefs.map(b => String(b.application ?? "Sin dato"))).map(([application, count]) => ({ application, count })).sort((a, b) => b.count - a.count),
    byStatus: count(rows.map(r => r.status)).map(([status, count]) => ({ status, count })),
    responseTimes: buckets.map(([label, max], i) => ({ label, count: times.filter(t => t < max && (i === 0 || t >= buckets[i - 1][1])).length })),
    demoRecords: rows.filter(r => isSimulated(r.id)).length,
  };
}
