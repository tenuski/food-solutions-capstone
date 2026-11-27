import { z } from "zod";
import { categories, statuses } from "./brief";

const date = z.string().refine(v => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v), "Fecha no válida.");
export const reportFiltersSchema = z.object({
  from: date.default(""), to: date.default(""),
  application: z.enum(["", ...categories]).default(""),
  status: z.enum(["", ...statuses]).default(""),
}).refine(v => !v.from || !v.to || v.from <= v.to, "La fecha inicial debe ser anterior o igual a la final.");
export type ReportFilters = z.infer<typeof reportFiltersSchema>;
export type ReportGroup = { label: string; count: number };
export type RequestReport = {
  generatedAt: string; filters: ReportFilters; total: number; companies: number;
  byStatus: ReportGroup[]; byApplication: ReportGroup[]; byMonth: ReportGroup[]; byFlavor: ReportGroup[];
};
export const reportNotice = "Solicitudes registradas, incluidos datos de demostración si existen. Estados actuales; no representan ventas ni compatibilidad técnica validada. Fechas de registro en UTC.";
export function reportSections(r: RequestReport): [string, ReportGroup[]][] {
  return [["Estados actuales", r.byStatus], ["Aplicaciones", r.byApplication], ["Solicitudes por mes", r.byMonth], ["Sabores más solicitados (10 primeros)", r.byFlavor]];
}
export function reportCsv(r: RequestReport) {
  const cell = (v: string | number) => { let s = String(v); if (/^[\s\u0000-\u001f]*[=+@-]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const rows: (string | number)[][] = [["Food Solutions", "Reporte de solicitudes"], ["Generado", r.generatedAt], ["Desde (UTC)", r.filters.from || "Sin límite"], ["Hasta (UTC)", r.filters.to || "Sin límite"], ["Aplicación", r.filters.application || "Todas"], ["Estado", r.filters.status || "Todos"], ["Solicitudes", r.total], ["Empresas (por nombre registrado)", r.companies], ["Nota", reportNotice], [], ["Sección", "Categoría", "Cantidad"]];
  for (const [section, groups] of reportSections(r)) for (const g of groups) rows.push([section,g.label,g.count]);
  return "\ufeff" + rows.map(row => row.map(cell).join(",")).join("\r\n");
}
