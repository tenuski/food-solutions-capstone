"use client";
import { useState, type FormEvent } from "react";
import { Download, Printer, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { applicationLabel, categories, statuses } from "@/lib/brief";
import { downloadFile } from "@/lib/request-export";
import { reportCsv, reportNotice, reportSections, type RequestReport } from "@/lib/reports";

export function ReportsPanel() {
  const [report,setReport] = useState<RequestReport | null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  async function generate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setReport(null);
    const params = new URLSearchParams(new FormData(e.currentTarget) as unknown as Record<string,string>);
    try {
      const response = await fetch("/api/reports?" + params);
      const data = await response.json() as RequestReport & {error?: string};
      if (!response.ok) throw new Error(data.error || "No se pudo generar el reporte.");
      setReport(data);
    } catch (err) {setError((err as Error).message);} finally {setBusy(false);}
  }
  return <section className="reports-panel" aria-label="Reportes de solicitudes">
    <div className="report-controls panel-card"><h2 className="text-2xl font-semibold">Reportes de solicitudes</h2><p className="my-3">Genere un resumen de todos los registros que coincidan con los filtros, sin el límite de 500 del listado.</p>
    <form className="report-filters brief-fields" onSubmit={generate}>
      <label>Desde (UTC)<input type="date" name="from" /></label><label>Hasta (UTC)<input type="date" name="to" /></label>
      <label>Aplicación del reporte<select name="application"><option value="">Todas las aplicaciones</option>{categories.map(c => <option key={c} value={c}>{applicationLabel(c)}</option>)}</select></label>
      <label>Estado del reporte<select name="status"><option value="">Todos los estados</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
      <Button disabled={busy}><BarChart3 />{busy ? "Generando..." : "Generar reporte"}</Button>
    </form></div>
    {error && <p role="alert" className="brief-error">{error}</p>}
    {!report && !busy && !error && <p className="py-8">Seleccione filtros o genere el reporte completo.</p>}
    {report && <article className="report-result">
      <header><h2 className="text-2xl font-semibold">Food Solutions · Reporte de solicitudes</h2><p>Generado: {new Date(report.generatedAt).toLocaleString("es")}</p><p>Periodo UTC: {report.filters.from || "Inicio de registros"} — {report.filters.to || "Sin fecha límite"}</p><p>Aplicación: {report.filters.application ? applicationLabel(report.filters.application) : "Todas"} · Estado: {report.filters.status || "Todos"}</p></header>
      <div className="report-actions"><Button variant="outline" onClick={() => downloadFile("reporte-food-solutions.csv",reportCsv(report),"text/csv;charset=utf-8")}><Download /> Descargar CSV</Button><Button variant="outline" onClick={() => window.print()}><Printer /> Imprimir / Guardar PDF</Button></div>
      <dl className="kpi-grid"><div className="kpi"><dt>Solicitudes</dt><dd>{report.total}</dd></div><div className="kpi"><dt>Empresas por nombre registrado</dt><dd>{report.companies}</dd></div></dl>
      <p className="report-note">{reportNotice}</p>
      {report.total === 0 ? <p role="status" className="py-8">No hay solicitudes para los filtros seleccionados.</p> : <div className="report-grid">{reportSections(report).map(([title,groups]) => <section key={title}><h3 className="text-lg font-semibold">{title}</h3><table><thead><tr><th scope="col">Categoría</th><th scope="col">Cantidad</th><th scope="col">% del total</th></tr></thead><tbody>{groups.map(g => <tr key={g.label}><th scope="row">{title === "Aplicaciones" ? applicationLabel(g.label) : g.label}</th><td>{g.count}</td><td>{(g.count/report.total*100).toLocaleString("es",{maximumFractionDigits:1})}%</td></tr>)}</tbody></table></section>)}</div>}
    </article>}
  </section>;
}
