"use client";
import { useEffect, useState } from "react";
import { BadgeCheck, CircleDollarSign, FileText, Hourglass, Percent, TrendingUp } from "lucide-react";
import { applicationLabel } from "@/lib/brief";
import { money, stageLabel, type SalesSummary } from "@/lib/sales";
import { ChartCard, Columns, HBars, Kpi, SimulatedNote, monthLabel } from "@/components/admin/charts";

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const compact = (cents: number) => "S/ " + (cents / 100 >= 1000 ? `${(cents / 100000).toLocaleString("en-US", { maximumFractionDigits: 1 })} mil` : (cents / 100).toFixed(0));

export function SalesPanel() {
  const [data, setData] = useState<SalesSummary | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/sales").then(async r => { const body = await r.json() as SalesSummary & { error?: string }; if (!r.ok) throw new Error(body.error); setData(body); }).catch(e => setError((e as Error).message));
  }, []);
  if (error) return <p role="alert" className="brief-error">{error}</p>;
  if (!data) return <p role="status">Calculando...</p>;
  const percent = (value: number | null) => value === null ? "Sin datos" : `${value} %`;
  return <section aria-label="Tablero de ventas" className="dashboard">
    <div className="dashboard-head"><p>Montos en soles, IGV incluido (18 %).</p><SimulatedNote count={data.demoRecords} total={data.total} /></div>
    <dl className="kpi-grid">
      <Kpi icon={<CircleDollarSign size={18} />} label="Ventas cerradas (con IGV)" value={money(data.wonCents)} tone="good" />
      <Kpi icon={<Hourglass size={18} />} label="Cotizado pendiente (con IGV)" value={money(data.openQuotedCents)} />
      <Kpi icon={<BadgeCheck size={18} />} label="Ventas ganadas" value={data.wonCount} />
      <Kpi icon={<Percent size={18} />} label="Cierre (ganadas / cerradas)" value={percent(data.closeRate)} />
      <Kpi icon={<TrendingUp size={18} />} label="Conversión (ganadas / solicitudes)" value={percent(data.conversionRate)} />
      <Kpi icon={<FileText size={18} />} label="Solicitudes" value={data.total} />
    </dl>
    <div className="chart-grid">
      <ChartCard title="Embudo comercial" subtitle="Solicitudes según su etapa de venta actual">
        <HBars items={data.funnel.map(f => ({ label: stageLabel(f.stage), value: f.count, text: String(f.count), tone: f.stage === "Perdida" ? "bad" as const : undefined }))} />
      </ChartCard>
      <ChartCard title="Ventas por mes de cierre" subtitle="Monto ganado con IGV">
        <Columns empty="Sin ventas cerradas todavía." items={data.byMonth.map(m => ({ label: monthLabel(m.month), value: m.cents, text: compact(m.cents), hint: `${monthLabel(m.month)}: ${money(m.cents)} · ${m.count} ventas` }))} />
      </ChartCard>
      <ChartCard title="Solicitudes recibidas por mes" subtitle="Fecha de registro de la solicitud">
        <Columns items={data.received.map(m => ({ label: monthLabel(m.month), value: m.count, text: String(m.count), hint: `${monthLabel(m.month)}: ${m.count} solicitudes, ${m.won} ganadas a la fecha` }))} />
      </ChartCard>
      <ChartCard title="Ventas por aplicación" subtitle="Monto ganado con IGV">
        <HBars empty="Sin ventas cerradas todavía." items={data.byApplication.map(a => ({ label: applicationLabel(a.application), value: a.cents, text: money(a.cents), hint: `${applicationLabel(a.application)}: ${a.count} ventas` }))} />
      </ChartCard>
      <ChartCard title="Sabores con más ventas" subtitle="Los 10 con mayor monto">
        <HBars empty="Sin ventas cerradas todavía." items={data.byFlavor.map(f => ({ label: capital(f.flavor), value: f.cents, text: money(f.cents), hint: `${capital(f.flavor)}: ${f.count} ventas` }))} />
      </ChartCard>
      <ChartCard title="Motivos de pérdida" subtitle="Clientes que no compraron">
        <HBars empty="Sin ventas perdidas." items={data.lostReasons.map(l => ({ label: l.reason, value: l.count, text: String(l.count) }))} />
      </ChartCard>
      <ChartCard title="Clientes" subtitle="Ordenados por monto ganado" wide>
        <div className="sales-table"><table><thead><tr><th scope="col">Empresa</th><th scope="col">Solicitudes</th><th scope="col">Ventas</th><th scope="col">Monto</th></tr></thead>
          <tbody>{data.clients.map(c => <tr key={c.company}><th scope="row">{c.company}</th><td>{c.requests}</td><td>{c.sales}</td><td>{money(c.cents)}</td></tr>)}</tbody></table></div>
      </ChartCard>
    </div>
  </section>;
}
