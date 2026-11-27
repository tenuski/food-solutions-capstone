"use client";
import { useEffect, useState } from "react";
import { money, type SalesSummary } from "@/lib/sales";

function Bars({ title, items }: { title: string; items: { label: string; value: number; text: string }[] }) {
  const max = Math.max(1, ...items.map(i => i.value));
  return <section className="sales-block"><h3 className="text-lg font-semibold">{title}</h3>
    {items.length ? <ul>{items.map(i => <li key={i.label} className="sales-bar"><span>{i.label}</span><span className="sales-track"><span style={{ width: `${i.value * 100 / max}%` }} /></span><strong>{i.text}</strong></li>)}</ul> : <p>Sin ventas cerradas todavía.</p>}
  </section>;
}

export function SalesPanel() {
  const [data, setData] = useState<SalesSummary | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/sales").then(async r => { const body = await r.json() as SalesSummary & { error?: string }; if (!r.ok) throw new Error(body.error); setData(body); }).catch(e => setError((e as Error).message));
  }, []);
  if (error) return <p role="alert" className="brief-error">{error}</p>;
  if (!data) return <p role="status">Calculando...</p>;
  const percent = (value: number | null) => value === null ? "Sin datos" : `${value} %`;
  return <section aria-label="Tablero de ventas">
    {data.demoRecords > 0 && <p role="note" className="sales-demo">{data.demoRecords} de {data.total} solicitudes son datos de demostración. No representan ventas reales de Food Solutions.</p>}
    <dl className="admin-metrics">
      <div><dt>Ventas cerradas (con IGV)</dt><dd>{money(data.wonCents)}</dd></div>
      <div><dt>Cotizado pendiente (con IGV)</dt><dd>{money(data.openQuotedCents)}</dd></div>
      <div><dt>Ventas ganadas</dt><dd>{data.wonCount}</dd></div>
      <div><dt>Cierre (ganadas / cerradas)</dt><dd>{percent(data.closeRate)}</dd></div>
      <div><dt>Conversión (ganadas / solicitudes)</dt><dd>{percent(data.conversionRate)}</dd></div>
      <div><dt>Solicitudes</dt><dd>{data.total}</dd></div>
    </dl>
    <Bars title="Embudo comercial" items={data.funnel.map(f => ({ label: f.stage, value: f.count, text: String(f.count) }))} />
    <Bars title="Ventas por mes de cierre" items={data.byMonth.map(m => ({ label: m.month, value: m.cents, text: money(m.cents) }))} />
    <Bars title="Sabores con más ventas" items={data.byFlavor.map(f => ({ label: f.flavor.charAt(0).toUpperCase() + f.flavor.slice(1), value: f.cents, text: money(f.cents) }))} />
    <section className="sales-block"><h3 className="text-lg font-semibold">Clientes</h3>
      <div className="sales-table"><table><thead><tr><th scope="col">Empresa</th><th scope="col">Solicitudes</th><th scope="col">Ventas</th><th scope="col">Monto</th></tr></thead>
        <tbody>{data.clients.map(c => <tr key={c.company}><th scope="row">{c.company}</th><td>{c.requests}</td><td>{c.sales}</td><td>{money(c.cents)}</td></tr>)}</tbody></table></div>
    </section>
  </section>;
}
