"use client";
import { useEffect, useState } from "react";
import { AlarmClock, ClipboardCheck, FileCheck2, Timer } from "lucide-react";
import { applicationLabel } from "@/lib/brief";
import type { indicators } from "@/lib/indicators";
import { ChartCard, Columns, HBars, Kpi, SimulatedNote, monthLabel } from "@/components/admin/charts";

export function IndicatorsPanel() {
  const [data, setData] = useState<ReturnType<typeof indicators> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/indicators").then(async r => { const body = await r.json() as ReturnType<typeof indicators> & { error?: string }; if (!r.ok) throw new Error(body.error); setData(body); }).catch(e => setError((e as Error).message));
  }, []);
  if (error) return <p role="alert" className="brief-error">{error}</p>;
  if (!data) return <p role="status">Calculando...</p>;
  const show = (value: number | null, unit: string) => value === null ? "Sin datos" : `${value} ${unit}`;
  return <section aria-label="Indicadores de atención" className="dashboard">
    <div className="dashboard-head"><p>Calculado sobre {data.total} solicitudes registradas.</p><SimulatedNote count={data.demoRecords} total={data.total} /></div>
    <dl className="kpi-grid kpi-grid-4">
      <Kpi icon={<Timer size={18} />} label="Tiempo medio hasta la primera atención" value={show(data.averageResponseHours, "h")} hint="Desde el registro hasta la primera actuación" />
      <Kpi icon={<ClipboardCheck size={18} />} label="Solicitudes atendidas" value={show(data.attendedPercent, "%")} hint={`${data.attended} de ${data.total}`} tone="good" />
      <Kpi icon={<FileCheck2 size={18} />} label="Con ficha técnica completa" value={show(data.completePercent, "%")} hint="pH, proceso y restricciones" />
      <Kpi icon={<AlarmClock size={18} />} label="Sin atender más de 12 h" value={data.overdue} hint="Nuevas sin ninguna actuación" tone={data.overdue ? "warn" : undefined} />
    </dl>
    <div className="chart-grid">
      <ChartCard title="Solicitudes recibidas por mes" subtitle="Pase el cursor para ver cuántas se atendieron">
        <Columns items={data.byMonth.map(m => ({ label: monthLabel(m.month), value: m.received, text: String(m.received), hint: `${monthLabel(m.month)}: ${m.received} recibidas, ${m.attended} atendidas` }))} />
      </ChartCard>
      <ChartCard title="Tiempo hasta la primera atención" subtitle="Solicitudes atendidas, por rango">
        <HBars items={data.responseTimes.map(b => ({ label: b.label, value: b.count, text: String(b.count) }))} />
      </ChartCard>
      <ChartCard title="Solicitudes por aplicación">
        <HBars items={data.byApplication.map(a => ({ label: applicationLabel(a.application), value: a.count, text: String(a.count) }))} />
      </ChartCard>
      <ChartCard title="Estado actual de las solicitudes">
        <HBars items={data.byStatus.map(s => ({ label: s.status, value: s.count, text: String(s.count) }))} />
      </ChartCard>
    </div>
  </section>;
}
