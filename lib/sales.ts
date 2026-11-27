import { z } from "zod";
import { shortRef } from "./brief";

export const dealStages = ["Muestra enviada", "Cotizada", "Ganada", "Perdida"] as const;
export type DealStage = typeof dealStages[number];
export const IGV_PERCENT = 18;
/** Visible text for a stage. The stored value stays "Perdida". */
export const stageLabel = (stage: string) => stage === "Perdida" ? "No compró" : stage;

/** Allowed next stages. A quotation can be corrected while it is still open. */
export const transitions: Record<DealStage | "Sin muestra", readonly DealStage[]> = {
  "Sin muestra": ["Muestra enviada", "Perdida"],
  "Muestra enviada": ["Cotizada", "Perdida"],
  "Cotizada": ["Cotizada", "Ganada", "Perdida"],
  "Ganada": [],
  "Perdida": [],
};

const revision = z.string().uuid().nullable();
export const dealSchema = z.discriminatedUnion("stage", [
  z.object({ stage: z.literal("Muestra enviada"), revision }).strict(),
  z.object({
    stage: z.literal("Cotizada"), revision,
    product: z.string().trim().min(3).max(160),
    quantityKg: z.number().positive().max(100000).multipleOf(0.01),
    unitPrice: z.number().positive().max(100000).multipleOf(0.01),
  }).strict(),
  z.object({ stage: z.literal("Ganada"), revision }).strict(),
  z.object({ stage: z.literal("Perdida"), revision, lostReason: z.string().trim().min(5).max(300) }).strict(),
]);

export type Deal = {
  stage: DealStage; product: string; quantityKg: number; unitPriceCents: number; totalCents: number;
  lostReason: string; quotedAt: string | null; closedAt: string | null; revision: string; updatedAt: string;
};

/** Money is kept in cents so sums never accumulate decimal errors. */
export function amounts(quantityKg: number, unitPriceCents: number) {
  const subtotal = Math.round(Math.round(quantityKg * 100) * unitPriceCents / 100);
  const igv = Math.round(subtotal * IGV_PERCENT / 100);
  return { subtotal, igv, total: subtotal + igv };
}
export const money = (cents: number) => "S/ " + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Seeded (simulated) records use this id prefix; real requests use random UUIDs. */
export const SIMULATED_ID_PREFIX = "00000000-0000-4000-8000-";
export const isSimulated = (id: string | null | undefined) => !!id && id.startsWith(SIMULATED_ID_PREFIX);

export type SalesRow = { id?: string; company: string; flavor: string; application?: string | null; stage: DealStage | null; totalCents: number | null; lostReason?: string | null; closedAt: string | null; createdAt: string };

export function salesSummary(rows: SalesRow[]) {
  const stages = ["Sin muestra", ...dealStages] as const;
  const won = rows.filter(r => r.stage === "Ganada");
  const lost = rows.filter(r => r.stage === "Perdida").length;
  const sum = (list: SalesRow[]) => list.reduce((total, r) => total + (r.totalCents ?? 0), 0);
  function group(list: SalesRow[], key: (r: SalesRow) => string) {
    const map = new Map<string, SalesRow[]>();
    for (const row of list) map.set(key(row), [...(map.get(key(row)) ?? []), row]);
    return [...map];
  }
  return {
    total: rows.length,
    funnel: stages.map(stage => ({ stage, count: rows.filter(r => (r.stage ?? "Sin muestra") === stage).length })),
    wonCount: won.length,
    wonCents: sum(won),
    openQuotedCents: sum(rows.filter(r => r.stage === "Cotizada")),
    // Share of closed opportunities (won or lost) that ended in a sale.
    closeRate: won.length + lost ? Math.round(won.length * 1000 / (won.length + lost)) / 10 : null,
    conversionRate: rows.length ? Math.round(won.length * 1000 / rows.length) / 10 : null,
    byMonth: group(won, r => (r.closedAt ?? "").slice(0, 7)).map(([month, list]) => ({ month, count: list.length, cents: sum(list) })).sort((a, b) => a.month.localeCompare(b.month)),
    byFlavor: group(won, r => r.flavor.trim().toLowerCase()).map(([flavor, list]) => ({ flavor, count: list.length, cents: sum(list) })).sort((a, b) => b.cents - a.cents).slice(0, 10),
    clients: group(rows, r => r.company.trim().toLowerCase()).map(([, list]) => ({ company: list[0].company.trim(), requests: list.length, sales: list.filter(r => r.stage === "Ganada").length, cents: sum(list.filter(r => r.stage === "Ganada")) })).sort((a, b) => b.cents - a.cents || a.company.localeCompare(b.company)),
    byApplication: group(won, r => r.application ?? "Sin dato").map(([application, list]) => ({ application, count: list.length, cents: sum(list) })).sort((a, b) => b.cents - a.cents),
    lostReasons: group(rows.filter(r => r.stage === "Perdida"), r => (r.lostReason ?? "").trim() || "Sin motivo").map(([reason, list]) => ({ reason, count: list.length })).sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason)).slice(0, 8),
    received: group(rows, r => r.createdAt.slice(0, 7)).map(([month, list]) => ({ month, count: list.length, won: list.filter(r => r.stage === "Ganada").length })).sort((a, b) => a.month.localeCompare(b.month)),
    demoRecords: rows.filter(r => isSimulated(r.id)).length,
  };
}
export type SalesSummary = ReturnType<typeof salesSummary>;

const escape = (value: string) => value.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export function quoteHtml(id: string, client: { company: string; name: string; email: string }, deal: Pick<Deal, "product" | "quantityKg" | "unitPriceCents" | "quotedAt">) {
  const { subtotal, igv, total } = amounts(deal.quantityKg, deal.unitPriceCents);
  const row = (label: string, value: string) => `<tr><th>${label}</th><td>${escape(value)}</td></tr>`;
  return `<!doctype html><html lang="es"><meta charset="utf-8"><title>Cotización ${escape(shortRef(id))}</title>
<style>body{font:15px sans-serif;max-width:640px;margin:32px auto;color:#173c2d}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border-bottom:1px solid #cad7cd;padding:8px;text-align:left}</style>
<h1>Food Solutions · Cotización</h1><p><strong>Documento académico de demostración. Sin valor comercial ni tributario.</strong></p>
<table>${row("Referencia", shortRef(id))}${row("Fecha", (deal.quotedAt ?? "").slice(0, 10))}${row("Empresa", client.company)}${row("Contacto", `${client.name} · ${client.email}`)}</table>
<table>${row("Producto", deal.product)}${row("Cantidad (kg)", String(deal.quantityKg))}${row("Precio por kg", money(deal.unitPriceCents))}${row("Subtotal", money(subtotal))}${row(`IGV ${IGV_PERCENT}%`, money(igv))}${row("Total", money(total))}</table>
<p>Sujeta a evaluación técnica y aprobación de muestra.</p></html>`;
}
