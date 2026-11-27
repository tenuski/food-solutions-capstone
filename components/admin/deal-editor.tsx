"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/request-export";
import { amounts, money, quoteHtml, transitions, type Deal } from "@/lib/sales";

type Props = { id: string; client: { company: string; name: string; email: string }; editable: boolean; version: string; onChange: () => void };

export function DealEditor({ id, client, editable, version, onChange }: Props) {
  const [deal, setDeal] = useState<Deal | null>(null);
  const [approved, setApproved] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState({ product: "", quantity: "", price: "", reason: "" });
  async function load() {
    setError("");
    try {
      const response = await fetch(`/api/requests/${id}/deal`);
      const data = await response.json() as { deal: Deal | null; sampleApproved: boolean; error?: string };
      if (!response.ok) throw new Error(data.error);
      setDeal(data.deal); setApproved(data.sampleApproved); setReady(true);
      if (data.deal?.quotedAt) setDraft(d => ({ ...d, product: data.deal!.product, quantity: String(data.deal!.quantityKg), price: (data.deal!.unitPriceCents / 100).toFixed(2) }));
    } catch (e) { setError((e as Error).message); }
  }
  useEffect(() => { void load(); }, [id, version]);
  async function save(change: Record<string, unknown>) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/requests/${id}/deal`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...change, revision: deal?.revision ?? null }) });
      const data = await response.json() as { deal: Deal; error?: string };
      if (!response.ok) throw new Error(data.error);
      setDeal(data.deal); onChange();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  function quote(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void save({ stage: "Cotizada", product: draft.product, quantityKg: Number(draft.quantity), unitPrice: Number(draft.price) });
  }
  const stage = deal?.stage ?? "Sin muestra";
  const next = transitions[stage];
  const preview = Number(draft.quantity) > 0 && Number(draft.price) > 0 ? amounts(Number(draft.quantity), Math.round(Number(draft.price) * 100)) : null;
  return <section className="panel-card deal-card" aria-label="Seguimiento comercial">
    <h3 className="card-title">Seguimiento comercial: {ready ? stage : "cargando..."}</h3>
    <ol className="deal-steps">{["Muestra enviada", "Cotizada", "Ganada"].map((step, index) => <li key={step} data-done={["Muestra enviada", "Cotizada", "Ganada"].indexOf(stage) >= index}>{step}</li>)}</ol>
    {deal?.quotedAt && <p className="deal-quote">Cotización: {deal.product} · {deal.quantityKg} kg × {money(deal.unitPriceCents)} · total con IGV <strong>{money(deal.totalCents)}</strong></p>}
    {deal?.stage === "Perdida" && <p className="deal-lost">Motivo: {deal.lostReason}</p>}
    {deal?.quotedAt && <Button variant="outline" onClick={() => downloadFile(`cotizacion-${id.slice(0, 8)}.html`, quoteHtml(id, client, deal), "text/html;charset=utf-8")}><Download /> Descargar cotización</Button>}
    {ready && !editable && next.length > 0 && <p className="mt-3 text-sm">Solo Comercial o Administrador pueden avanzar la venta.</p>}
    {ready && editable && <>
      {next.includes("Muestra enviada") && <div className="my-4"><Button disabled={busy || !approved} onClick={() => save({ stage: "Muestra enviada" })}>Registrar muestra enviada</Button>{!approved && <p className="mt-2 text-sm">Requiere la decisión técnica Preparar muestra.</p>}</div>}
      {next.includes("Cotizada") && <form onSubmit={quote} className="brief-fields form-2col">
        <label className="span-2">Producto cotizado<input required minLength={3} maxLength={160} value={draft.product} onChange={e => setDraft({ ...draft, product: e.target.value })} /></label>
        <label>Cantidad (kg)<input required type="number" min="0.01" step="0.01" value={draft.quantity} onChange={e => setDraft({ ...draft, quantity: e.target.value })} /></label>
        <label>Precio por kg sin IGV (S/)<input required type="number" min="0.01" step="0.01" value={draft.price} onChange={e => setDraft({ ...draft, price: e.target.value })} /></label>
        {preview && <p className="span-2 deal-preview">Subtotal {money(preview.subtotal)} · IGV {money(preview.igv)} · Total {money(preview.total)}</p>}
        <Button className="span-2 justify-self-start" disabled={busy}>{stage === "Cotizada" ? "Actualizar cotización" : "Guardar cotización"}</Button>
      </form>}
      {next.includes("Ganada") && <Button className="mb-4" disabled={busy} onClick={() => save({ stage: "Ganada" })}>Marcar venta ganada</Button>}
      {next.includes("Perdida") && <div className="brief-fields lost-row"><label>Motivo de pérdida<input maxLength={300} value={draft.reason} onChange={e => setDraft({ ...draft, reason: e.target.value })} /></label><Button variant="outline" disabled={busy || draft.reason.trim().length < 5} onClick={() => save({ stage: "Perdida", lostReason: draft.reason })}>Marcar venta perdida</Button></div>}
    </>}
    {error && <p role="alert" className="brief-error">{error}</p>}
  </section>;
}
