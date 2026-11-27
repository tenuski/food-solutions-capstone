"use client";
import { useEffect, useState } from "react";
import { RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { applicationLabel, categories } from "@/lib/brief";
import { type ContentRecord, type SiteContent, siteContentSchema } from "@/lib/site-content";

export function ContentEditor() {
  const [saved, setSaved] = useState<ContentRecord | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(saved?.content);
  async function load() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/content", { cache: "no-store" });
      const data = await response.json() as ContentRecord & { error?: string };
      if (!response.ok) throw new Error(data.error);
      setSaved(data); setDraft(current => current ?? data.content);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  useEffect(() => { void load(); }, []);
  async function save() {
    const parsed = siteContentSchema.safeParse(draft);
    if (!parsed.success || !saved) { setError("Revise los textos: todos son obligatorios, con al menos 10 caracteres."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: parsed.data, revision: saved.revision }) });
      const data = await response.json() as ContentRecord & { error?: string };
      if (!response.ok) throw new Error(data.error);
      setSaved(data); setDraft(data.content); setMessage("Contenido publicado en la página local.");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <section className="catalog-editor panel-card" aria-labelledby="content-title">
    <div className="flex flex-wrap justify-between gap-3"><h2 id="content-title" className="text-xl font-semibold">Contenido de la página</h2><Button variant="outline" disabled={busy} onClick={load}><RefreshCw /> Recargar contenido</Button></div>
    <p className="my-3 text-sm">Los textos se publican como orientación preliminar. Las fórmulas y la compatibilidad requieren validación del laboratorio.</p>
    {draft && <fieldset disabled={busy} className="brief-fields form-2col">
      {([['heroTitle','Título del inicio',110],['heroDescription','Presentación de la empresa',400],['companyTitle','Título de empresa',160],['contactDescription','Texto de contacto',400]] as const).map(([key,label,max]) => <label key={key}>{label}<textarea rows={3} maxLength={max} value={draft[key]} onChange={e => { setDraft({ ...draft, [key]: e.target.value }); setMessage(""); }} /></label>)}
      {categories.map(category => <label key={category}>Orientación preliminar · {applicationLabel(category)}<textarea rows={4} maxLength={800} value={draft.guidance[category]} onChange={e => { setDraft({ ...draft, guidance: { ...draft.guidance, [category]: e.target.value } }); setMessage(""); }} /></label>)}
    </fieldset>}
    {error && <p role="alert" className="brief-error">{error}</p>}{message && <p role="status" className="my-4">{message}</p>}
    <div className="flex flex-wrap gap-3"><Button disabled={busy || !dirty} onClick={save}><Save /> Publicar contenido</Button><Button variant="outline" disabled={busy || !dirty} onClick={() => { setDraft(saved?.content ?? null); setError(""); setMessage(""); }}>Descartar cambios</Button></div>
  </section>;
}
