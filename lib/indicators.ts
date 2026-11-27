export type IndicatorRow = { status: string; payload: string; created_at: string; first_action: string | null };

export function indicators(rows: IndicatorRow[], now = Date.now()) {
  const hours = (from: string, to: number) => (to - Date.parse(from)) / 3600000;
  const attended = rows.filter(r => r.first_action);
  const times = attended.map(r => hours(r.created_at, Date.parse(r.first_action!)));
  const complete = rows.filter(r => { const b = JSON.parse(r.payload); return [b.ph, b.process, b.restrictions].every(v => typeof v === "string" && v.trim()); });
  const percent = (part: number) => rows.length ? Math.round(part * 1000 / rows.length) / 10 : null;
  return {
    total: rows.length,
    attended: attended.length,
    attendedPercent: percent(attended.length),
    averageResponseHours: times.length ? Math.round(times.reduce((a, b) => a + b, 0) * 10 / times.length) / 10 : null,
    completePercent: percent(complete.length),
    overdue: rows.filter(r => !r.first_action && r.status === "Nueva" && hours(r.created_at, now) > 12).length,
  };
}
