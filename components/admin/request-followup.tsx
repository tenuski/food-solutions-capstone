"use client";
import { useEffect, useState, type ReactNode } from "react";
import { History, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { outcomes, reviewSchema, type TechnicalReview, type RequestEvent } from "@/lib/followup";

/** locked: visible name of the closed sale stage ("Ganada" / "No compró"); empty while the sale is open. */
export function RequestFollowup({ id, version, onSaved, children, locked = "" }: { id: string; version: string; onSaved: () => void; children?: ReactNode; locked?: string }) {
  const [review, setReview] = useState<TechnicalReview | null>(null);
  const [events, setEvents] = useState<RequestEvent[]>([]);
  const [draft, setDraft] = useState({ reviewer: "", outcome: outcomes[0] as typeof outcomes[number], note: "" });
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function load(preserve = true) {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/requests/${id}/followup`);
      const data = await response.json() as { review: TechnicalReview | null; events: RequestEvent[]; error?: string };
      if (!response.ok) throw new Error(data.error);
      setReview(data.review); setEvents(data.events); setReady(true);
      if (!preserve && data.review) setDraft({ reviewer: data.review.reviewer, outcome: data.review.outcome, note: data.review.note });
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  useEffect(() => { void load(false); }, [id]); // The parent remounts for each request.
  useEffect(() => { if (ready) void load(); }, [version]);
  // Nothing to save when the form matches the stored evaluation.
  const unchanged = !!review && draft.reviewer.trim() === review.reviewer && draft.outcome === review.outcome && draft.note.trim() === review.note;
  async function save() {
    if (unchanged || locked) return;
    const parsed = reviewSchema.safeParse({ ...draft, revision: review?.revision ?? null });
    if (!parsed.success) { setError("Complete el responsable (3 caracteres o más) y una nota de al menos 10 caracteres."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/requests/${id}/followup`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
      const data = await response.json() as { review: TechnicalReview; error?: string };
      if (!response.ok) throw new Error(data.error);
      setReview(data.review); await load(); setMessage("Evaluación registrada en el historial."); onSaved();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <section className="followup" aria-labelledby="followup-title">
    <div className="panel-card">
    <h3 id="followup-title" className="card-title">Evaluación del equipo técnico</h3>
    <p className="card-note">Decisión registrada por el equipo, no una recomendación automática. Con una cuenta individual se firma con el nombre de la cuenta.</p>
    {locked ? <div className="review-readonly" aria-label="Evaluación técnica (solo lectura)">
      <p className="readonly-note">La venta ya está cerrada ({locked}). La evaluación técnica queda solo como lectura.</p>
      {review ? <dl className="brief-dl"><div><dt>Responsable de la evaluación</dt><dd>{review.reviewer}</dd></div><div><dt>Decisión técnica</dt><dd>{review.outcome}</dd></div><div className="span-2"><dt>Notas y próximos pasos</dt><dd>{review.note}</dd></div><div><dt>Registrada</dt><dd>{new Date(review.updated_at).toLocaleString("es")}</dd></div></dl> : <p className="text-sm">Sin evaluación registrada.</p>}
      {error && <p className="brief-error" role="alert">{error}</p>}
    </div> : <>
    <fieldset className="brief-fields form-2col" disabled={!ready || busy}>
      <label>Responsable de la evaluación<input maxLength={120} value={draft.reviewer} onChange={e => setDraft({ ...draft, reviewer: e.target.value })} /></label>
      <label>Decisión técnica<select value={draft.outcome} onChange={e => setDraft({ ...draft, outcome: e.target.value as typeof outcomes[number] })}>{outcomes.map(outcome => <option key={outcome}>{outcome}</option>)}</select></label>
      <label className="span-2">Notas y próximos pasos<textarea rows={3} maxLength={3000} value={draft.note} onChange={e => setDraft({ ...draft, note: e.target.value })} /></label>
    </fieldset>
    {error && <p className="brief-error" role="alert">{error}</p>}{message && <p role="status" className="my-3">{message}</p>}
    {ready && unchanged && <p className="mb-3 text-xs">Sin cambios respecto de la evaluación guardada.</p>}
    <div className="flex flex-wrap gap-3"><Button disabled={!ready || busy || unchanged} onClick={save}><Save /> {busy ? "Guardando..." : "Guardar evaluación"}</Button><Button variant="outline" disabled={busy} onClick={() => load()}><RefreshCw /> Recargar historial</Button></div>
    </>}
    </div>
    {children}
    <div className="panel-card">
    <h3 className="card-title flex items-center gap-2"><History size={18} /> Historial de atención</h3>
    <ol className="request-history">{events.map(event => <li key={event.id}><strong>{event.kind}</strong><time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString("es")}</time>{event.kind === "Evaluación técnica" ? (() => { const entry = JSON.parse(event.detail); return <p>{entry.reviewer} · {entry.outcome}<br />{entry.note}</p>; })() : <p>{event.kind === "Venta" ? event.detail.replace(/^Perdida/, "No compró") : event.detail}</p>}</li>)}</ol>
    {ready && !events.length && <p className="my-4 text-sm">Sin actuaciones registradas. Los cambios anteriores a este historial no se reconstruyen.</p>}
    </div>
  </section>;
}
