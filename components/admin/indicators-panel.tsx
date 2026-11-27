"use client";
import { useEffect, useState } from "react";
import type { indicators } from "@/lib/indicators";

export function IndicatorsPanel() {
  const [data, setData] = useState<ReturnType<typeof indicators> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/indicators").then(async r => { const body = await r.json() as ReturnType<typeof indicators> & { error?: string }; if (!r.ok) throw new Error(body.error); setData(body); }).catch(e => setError((e as Error).message));
  }, []);
  if (error) return <p role="alert" className="brief-error">{error}</p>;
  if (!data) return <p role="status">Calculando...</p>;
  const show = (value: number | null, unit: string) => value === null ? "Sin datos" : `${value} ${unit}`;
  return <section aria-label="Indicadores de atención">
    <dl className="admin-metrics">
      <div><dt>Tiempo medio hasta la primera atención</dt><dd>{show(data.averageResponseHours, "h")}</dd></div>
      <div><dt>Solicitudes atendidas</dt><dd>{show(data.attendedPercent, "%")}</dd></div>
      <div><dt>Con ficha técnica completa</dt><dd>{show(data.completePercent, "%")}</dd></div>
      <div><dt>Sin atender más de 12 h</dt><dd>{data.overdue}</dd></div>
    </dl>
    <p className="text-sm">Calculado sobre {data.total} solicitudes registradas, incluidas las de demostración.</p>
  </section>;
}
