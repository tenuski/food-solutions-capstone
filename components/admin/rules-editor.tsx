"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { applicationLabel, categories } from "@/lib/brief";
import { verdicts, type Rule } from "@/lib/compat";

export function RulesEditor({ rules, editable, reload }: { rules: Rule[]; editable: boolean; reload: () => Promise<void> }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { void reload(); }, []);
  async function send(url: string, init: RequestInit) {
    setBusy(true); setError("");
    try {
      const response = await fetch(url, init);
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error);
      await reload(); return true;
    } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); }
  }
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = e.currentTarget;
    const form = new FormData(target);
    const number = (key: string) => form.get(key) === "" ? null : Number(form.get(key));
    const rule = { application: form.get("application"), keyword: form.get("keyword"), phMin: number("phMin"), phMax: number("phMax"), verdict: form.get("verdict"), explanation: form.get("explanation"), validatedBy: form.get("validatedBy") };
    if (await send("/api/rules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rule) })) target.reset();
  }
  return <section aria-label="Reglas de compatibilidad" className="split-layout">
    <div className="panel-card">
    <h2 className="card-title">Reglas registradas ({rules.length})</h2>
    <p className="card-note">Apoyo a la decisión. Una regla sin responsable de validación se muestra como no validada.</p>
    <div className="data-table"><table><thead><tr><th scope="col">Aplicación y sabor</th><th scope="col">Resultado</th><th scope="col">Explicación</th><th scope="col">Validación</th>{editable && <th scope="col"><span className="sr-only">Acciones</span></th>}</tr></thead>
    <tbody>{rules.map(r => <tr key={r.id}><th scope="row"><strong>{r.keyword}</strong><small>{applicationLabel(r.application)}{(r.phMin !== null || r.phMax !== null) && ` · pH ${r.phMin ?? 0} a ${r.phMax ?? 14}`}</small></th><td><span className="pill" data-verdict={r.verdict}>{r.verdict}</span></td><td className="text-sm">{r.explanation}</td><td className="text-xs">{r.validatedBy ? `Validada por ${r.validatedBy}` : "No validada"}</td>{editable && <td><Button variant="outline" size="sm" disabled={busy} onClick={() => send(`/api/rules?id=${r.id}`, { method: "DELETE" })}><Trash2 /> Eliminar</Button></td>}</tr>)}</tbody></table></div>
    {!rules.length && <p className="my-4">Todavía no hay reglas.</p>}
    </div>
    {editable && <form onSubmit={add} className="brief-fields form-2col panel-card side-form"><h2 className="card-title span-2">Nueva regla</h2>
      <label>Aplicación<select name="application">{categories.map(c => <option key={c} value={c}>{applicationLabel(c)}</option>)}</select></label>
      <label>Sabor (palabra clave)<input name="keyword" required minLength={2} maxLength={60} /></label>
      <label>pH mínimo<input name="phMin" type="number" step="0.1" min="0" max="14" /></label>
      <label>pH máximo<input name="phMax" type="number" step="0.1" min="0" max="14" /></label>
      <label>Resultado<select name="verdict">{verdicts.map(v => <option key={v}>{v}</option>)}</select></label>
      <label className="span-2">Explicación<textarea name="explanation" required minLength={10} maxLength={500} rows={3} /></label>
      <label className="span-2">Validada por (vacío si no está validada)<input name="validatedBy" maxLength={120} /></label>
      <Button className="span-2 justify-self-start" disabled={busy}>Agregar regla</Button>
    </form>}
    {error && <p role="alert" className="brief-error">{error}</p>}
  </section>;
}
