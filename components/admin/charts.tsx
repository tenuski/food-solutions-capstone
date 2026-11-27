import type { ReactNode } from "react";
import { FlaskConical } from "lucide-react";

export type ChartItem = { label: string; value: number; text: string; hint?: string; tone?: "bad" };

/** Card wrapper shared by every chart and table in the panel. */
export function ChartCard({ title, subtitle, children, wide }: { title: string; subtitle?: string; children: ReactNode; wide?: boolean }) {
  return <section className={`panel-card chart-card${wide ? " wide" : ""}`} aria-label={title}>
    <header><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</header>
    {children}
  </section>;
}

/** Horizontal bars: one series, value always printed at the end of the bar. */
export function HBars({ items, empty = "Sin datos todavía." }: { items: ChartItem[]; empty?: string }) {
  const max = Math.max(1, ...items.map(i => i.value));
  if (!items.length) return <p className="chart-empty">{empty}</p>;
  return <ul className="hbars">{items.map(i => <li key={i.label} title={i.hint ?? `${i.label}: ${i.text}`} data-tone={i.tone}>
    <span className="hbars-label">{i.label}</span>
    <span className="hbars-track"><span style={{ width: `${Math.max(i.value ? 2 : 0, i.value * 100 / max)}%` }} /></span>
    <strong>{i.text}</strong>
  </li>)}</ul>;
}

/** Vertical columns for time series (months). Hover shows the exact value. */
export function Columns({ items, empty = "Sin datos todavía." }: { items: ChartItem[]; empty?: string }) {
  const max = Math.max(1, ...items.map(i => i.value));
  if (!items.length) return <p className="chart-empty">{empty}</p>;
  return <div className="columns-chart" role="list">{items.map(i => <div key={i.label} role="listitem" className="column" data-tip={i.hint ?? `${i.label}: ${i.text}`} tabIndex={0} aria-label={i.hint ?? `${i.label}: ${i.text}`}>
    <span className="column-value">{i.text}</span>
    <span className="column-bar" style={{ height: `${Math.max(i.value ? 3 : 0, i.value * 100 / max)}%` }} />
    <span className="column-label">{i.label}</span>
  </div>)}</div>;
}

export function Kpi({ label, value, hint, icon, tone }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode; tone?: "good" | "warn" }) {
  return <div className="kpi" data-tone={tone}>
    <dt>{icon}<span>{label}</span></dt>
    <dd>{value}</dd>
    {hint && <dd className="kpi-hint">{hint}</dd>}
  </div>;
}

/** Discreet notice that the shown records are simulated. */
export function SimulatedNote({ count, total }: { count: number; total: number }) {
  if (!count) return null;
  const text = `${count} de ${total} solicitudes son datos simulados para la demostración. No representan ventas ni clientes reales de Food Solutions.`;
  return <p role="note" className="sim-note" title={text}><FlaskConical size={14} aria-hidden /> Datos simulados<span className="sr-only">: {text}</span></p>;
}

const monthNames = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];
/** "2026-09" → "set 2026" */
export const monthLabel = (month: string) => { const [y, m] = month.split("-"); return m ? `${monthNames[Number(m) - 1]} ${y}` : month || "Sin fecha"; };
