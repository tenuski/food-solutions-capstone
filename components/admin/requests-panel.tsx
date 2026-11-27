"use client";
/* Full navigation avoids duplicate React contexts in the local Vinext Link shim. */
/* eslint-disable @next/next/no-html-link-for-pages */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, BarChart3, BookOpen, ClipboardList, Download, FileText, Gauge, Inbox, LogOut, Menu, PanelsTopLeft, RefreshCw, Scale, Search, ShoppingCart, Users, X } from "lucide-react";
import { applicationLabel, categories, shortRef, type Brief, type RequestRecord, statuses } from "@/lib/brief";
import { dealStages, stageLabel } from "@/lib/sales";
import { briefEntries, downloadFile, requestsCsv } from "@/lib/request-export";
import { Button } from "@/components/ui/button";
import { CatalogEditor } from "@/components/admin/catalog-editor";
import { ContentEditor } from "@/components/admin/content-editor";
import { RequestFollowup } from "@/components/admin/request-followup";
import { ReportsPanel } from "@/components/admin/reports-panel";
import { IndicatorsPanel } from "@/components/admin/indicators-panel";
import { RulesEditor } from "@/components/admin/rules-editor";
import { UsersPanel } from "@/components/admin/users-panel";
import { SalesPanel } from "@/components/admin/sales-panel";
import { DealEditor } from "@/components/admin/deal-editor";
import { Kpi } from "@/components/admin/charts";
import { assess, type Rule } from "@/lib/compat";
import { can, roleLabels, type SessionUser } from "@/lib/roles";

const icons: Record<string, typeof Inbox> = { Solicitudes: Inbox, Ventas: ShoppingCart, Indicadores: Gauge, Reportes: BarChart3, Reglas: Scale, "Catálogo": BookOpen, Contenido: PanelsTopLeft, Usuarios: Users };
const descriptions: Record<string, string> = {
  Solicitudes: "Atención, evaluación técnica y seguimiento comercial de cada solicitud.",
  Ventas: "Embudo, montos y clientes del flujo comercial.",
  Indicadores: "Tiempos y calidad de la atención.",
  Reportes: "Resúmenes filtrados para imprimir o exportar.",
  Reglas: "Reglas de compatibilidad que orientan la evaluación técnica.",
  "Catálogo": "Sabores ofrecidos en el formulario público.",
  Contenido: "Textos de la página pública.",
  Usuarios: "Cuentas del equipo y sus roles.",
};
const dateFormat = (iso: string) => new Date(iso).toLocaleDateString("es", { day: "2-digit", month: "short", year: "numeric" });

export function RequestsPanel() {
  const [auth, setAuth] = useState(false);
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<RequestRecord[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [application, setApplication] = useState("");
  const [phase, setPhase] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("Solicitudes");
  const [menu, setMenu] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [rules, setRules] = useState<Rule[]>([]);
  const [changes, setChanges] = useState(0);
  const detailRef = useRef<HTMLElement>(null);
  async function api(url: string, init?: RequestInit) {
    const response = await fetch(url, init);
    const data = await response.json() as { error?: string; requests: RequestRecord[] };
    if (!response.ok) { if (response.status === 401) { setAuth(false); setRows([]); setSelected(null); } throw new Error(data.error || "Operación no disponible."); }
    return data;
  }
  async function loadRules() {
    const response = await fetch("/api/rules");
    if (response.ok) setRules((await response.json() as { rules: Rule[] }).rules);
  }
  async function loadSession() {
    const response = await fetch("/api/admin/session");
    setUser((await response.json() as { user: SessionUser | null }).user);
  }
  async function load() {
    setBusy(true); setError("");
    try { const data = await api("/api/requests"); setRows(data.requests); await loadSession(); await loadRules(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/session").then(async response => { const data = await response.json() as { error?: string; authenticated: boolean }; if (!response.ok) throw new Error(data.error); if (cancelled) return; setAuth(data.authenticated); if (data.authenticated) await load(); }).catch(e => { if (!cancelled) setError(e.message); }).finally(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
    // Session is checked once when entering the panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const target = e.currentTarget; setBusy(true); setError("");
    try { await api("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: new FormData(target).get("username"), password: new FormData(target).get("password") }) }); target.reset(); setView("Solicitudes"); setAuth(true); await load(); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError("");
    try { await api("/api/admin/session", { method: "DELETE" }); setAuth(false); setRows([]); setSelected(null); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  async function update(id: string, next: string) {
    setBusy(true); setError("");
    try { await api(`/api/requests/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) }); await load(); }
    catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  function select(id: string) {
    setSelected(id);
    // On narrow screens the detail sits below the list: bring it into view.
    if (window.matchMedia("(max-width: 1100px)").matches) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  async function downloadSheet(record: RequestRecord, brief: Brief) {
    setError("");
    try {
      const response = await fetch(`/api/requests/${record.id}/followup`);
      const data = await response.json() as { review: { reviewer: string; outcome: string; note: string; updated_at: string } | null; error?: string };
      if (!response.ok) throw new Error(data.error);
      const { loadLogo, sheetPdf } = await import("@/lib/pdf-docs");
      const bytes = await sheetPdf({ id: record.id, brief, status: record.status, createdAt: record.created_at, review: data.review, issuer: user?.name ?? "Equipo Food Solutions", logo: await loadLogo() });
      downloadFile(`ficha-${shortRef(record.id)}.pdf`, bytes as Uint8Array<ArrayBuffer>, "application/pdf");
    } catch { setError("No se pudo generar el PDF de la ficha."); }
  }
  function go(item: string) { setView(item); setMenu(false); window.scrollTo({ top: 0 }); }
  const current = rows.find(r => r.id === selected);
  const detail: Brief | null = current ? JSON.parse(current.payload) : null;
  // "Sin fase" = no commercial stage yet. The reference is searchable with or without the "SOL-" prefix.
  const filtered = rows.filter(r => (!status || r.status === status) && (!phase || (phase === "Sin fase" ? !r.deal_stage : r.deal_stage === phase)) && (!application || (JSON.parse(r.payload) as Brief).application === application) && `${shortRef(r.id)} ${r.id} ${r.payload}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const newCount = rows.filter(r => r.status === "Nueva").length;
  const views = ["Solicitudes", "Ventas", "Indicadores", "Reportes", "Reglas", ...(user && can(user.role, "editSite") ? ["Catálogo", "Contenido", "Usuarios"] : [])];

  if (!ready || !auth) return <main className="admin-page admin-login-page">
    <section className="admin-login panel-card">
      <a href="/" className="admin-back"><ArrowLeft size={16} /> Food Solutions</a>
      {!ready ? <p role="status">Comprobando acceso...</p> : <>
        <h1 className="text-2xl font-semibold">Acceso al equipo</h1><p className="mt-2 mb-2 text-sm">Panel de solicitudes de desarrollo.</p>
        <form onSubmit={login} className="brief-fields"><label>Usuario (vacío para la contraseña de instalación)<input name="username" autoComplete="username" maxLength={40} /></label><label>Contraseña<input name="password" type="password" autoComplete="current-password" required maxLength={200} /></label><Button disabled={busy}>{busy ? "Ingresando..." : "Ingresar"}</Button></form>
      </>}
      {error && <p role="alert" className="brief-error my-5">{error}</p>}
    </section>
  </main>;

  return <main className="admin-page">
    <div className="admin-shell" data-menu={menu}>
      <aside className="admin-sidebar" aria-label="Menú del panel">
        <div className="sidebar-brand"><a href="/"><ArrowLeft size={16} /> Food Solutions</a><button type="button" className="sidebar-close" onClick={() => setMenu(false)} aria-label="Cerrar menú"><X size={20} /></button></div>
        <nav className="admin-views" aria-label="Secciones del panel">{views.map(item => { const Icon = icons[item] ?? FileText; return <button type="button" key={item} aria-pressed={view === item} onClick={() => go(item)}><Icon size={18} aria-hidden /><span>{item}</span>{item === "Solicitudes" && newCount > 0 && <span className="nav-badge" aria-label={`${newCount} nuevas`}>{newCount}</span>}</button>; })}</nav>
        {user && <div className="sidebar-user"><span className="avatar" aria-hidden>{user.name.trim().charAt(0).toUpperCase()}</span><span><strong>{user.name}</strong><small>{roleLabels[user.role]}</small></span></div>}
        <Button variant="outline" onClick={logout} disabled={busy} className="sidebar-logout"><LogOut /> Salir</Button>
      </aside>
      <div className="sidebar-scrim" onClick={() => setMenu(false)} aria-hidden />
      <div className="admin-main">
        <header className="admin-topbar">
          <button type="button" className="menu-button" onClick={() => setMenu(true)} aria-label="Abrir menú" aria-expanded={menu}><Menu size={22} /></button>
          <div className="topbar-title"><p>Gestión de solicitudes y ventas</p><h1>{view}</h1><span>{descriptions[view]}</span></div>
          <div className="topbar-meta"><span className="topbar-count">{rows.length} registradas · {newCount} nuevas</span><Button variant="outline" onClick={load} disabled={busy}><RefreshCw size={18} /> Actualizar</Button></div>
        </header>
        {error && <p role="alert" className="brief-error my-4">{error}</p>}
        <div className="admin-content">
          {view === "Reportes" && <ReportsPanel />}
          {view === "Ventas" && <SalesPanel />}
          {view === "Indicadores" && <IndicatorsPanel />}
          {view === "Reglas" && <RulesEditor rules={rules} editable={!!user && can(user.role, "editRules")} reload={loadRules} />}
          {view === "Usuarios" && user && can(user.role, "manageUsers") && <UsersPanel />}
          <div hidden={view !== "Solicitudes"}>
            <dl className="kpi-grid kpi-grid-4">
              {statuses.map(s => <Kpi key={s} label={s} value={rows.filter(r => r.status === s).length} icon={<span className="status-dot" data-status={s} />} />)}
              <Kpi label="Total registradas" value={rows.length} icon={<ClipboardList size={18} />} />
            </dl>
            <div className="admin-filters panel-card">
              <label><Search size={18} /><input aria-label="Buscar solicitudes" placeholder="Empresa, contacto o referencia (SOL-000111)" value={query} onChange={e => setQuery(e.target.value)} /></label>
              <select aria-label="Filtrar por estado" value={status} onChange={e => setStatus(e.target.value)}><option value="">Todos los estados</option>{statuses.map(s => <option key={s}>{s}</option>)}</select>
              <select aria-label="Filtrar por fase comercial" value={phase} onChange={e => setPhase(e.target.value)}><option value="">Todas las fases</option><option value="Sin fase">Sin fase comercial</option>{dealStages.map(s => <option key={s} value={s}>{stageLabel(s)}</option>)}</select>
              <select aria-label="Filtrar por aplicación" value={application} onChange={e => setApplication(e.target.value)}><option value="">Todas las aplicaciones</option>{categories.map(c => <option key={c} value={c}>{applicationLabel(c)}</option>)}</select>
              <div className="filter-actions">{(query || status || application || phase) && <Button variant="outline" onClick={() => { setQuery(""); setStatus(""); setApplication(""); setPhase(""); }}><X /> Limpiar filtros</Button>}<Button variant="outline" disabled={!filtered.length || busy} onClick={() => downloadFile("solicitudes-food-solutions.csv", requestsCsv(filtered), "text/csv;charset=utf-8")}><Download /> Exportar CSV</Button></div>
            </div>
            <div className="admin-workspace">
              <section aria-label="Listado de solicitudes" className="request-list panel-card">
                <p role="status" className="list-count">{filtered.length} de {rows.length} solicitudes cargadas (máximo 500)</p>
                {filtered.length === 0 ? <p className="p-6">{rows.length ? "No hay coincidencias con estos filtros." : "Todavía no hay solicitudes registradas."}</p> : <ul>{filtered.map(r => { const b: Brief = JSON.parse(r.payload); return <li key={r.id}><button className={`request-row ${selected === r.id ? "selected" : ""}`} onClick={() => select(r.id)} aria-pressed={selected === r.id}><span><strong>{b.company}</strong><small>{applicationLabel(b.application)} · {b.flavor}</small><small className="request-ref">{shortRef(r.id)} · {dateFormat(r.created_at)}</small></span><span className="request-row-meta"><strong className="request-status" data-status={r.status}>{r.status}</strong>{r.deal_stage ? <span className="phase-pill" data-phase={r.deal_stage}>{stageLabel(r.deal_stage)}</span> : <span className="phase-pill" data-phase="none">Sin fase</span>}</span></button></li>; })}</ul>}
              </section>
              <section ref={detailRef} className="request-detail" aria-label="Detalle de solicitud">
                {!current || !detail ? <div className="detail-empty panel-card"><Inbox size={36} aria-hidden /><p>Seleccione una solicitud de la lista para ver su ficha, la evaluación técnica y el seguimiento comercial.</p></div> : <>
                  <div className="detail-head panel-card">
                    <div className="detail-title"><div><h2>{detail.company}</h2><p>{detail.name} · {detail.email}</p><p className="detail-id" title={`Identificador interno: ${current.id}`}>Referencia {shortRef(current.id)}</p></div><button onClick={() => setSelected(null)} aria-label="Cerrar detalle" title="Cerrar detalle" className="icon-button"><X /></button></div>
                    <div className="detail-actions">
                      <label className="inline-field">Estado<select aria-label="Estado" disabled={busy || !user || !can(user.role, "changeStatus")} value={current.status} onChange={e => update(current.id, e.target.value)}>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
                      <Button variant="outline" onClick={() => downloadSheet(current, detail)}><Download /> Descargar ficha</Button>
                    </div>
                  </div>
                  <div className="detail-grid">
                    <div className="detail-col">
                      {(() => { const result = assess(detail, rules); return <aside aria-label="Orientación de compatibilidad" className="compat-card panel-card" data-verdict={result.verdict}><strong>Compatibilidad preliminar: {result.verdict}</strong>{result.reasons.map(reason => <p key={reason} className="text-sm">{reason}</p>)}<p className="text-xs">{result.ruleId ? (result.validatedBy ? `Regla validada por ${result.validatedBy}.` : "Regla de demostración, no validada por laboratorio.") : "La decisión corresponde al área técnica."}</p></aside>; })()}
                      <section className="panel-card" aria-label="Ficha técnica"><h3 className="card-title">Ficha técnica</h3><dl className="brief-dl">{briefEntries(detail).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl></section>
                    </div>
                    <div className="detail-col">
                      <RequestFollowup key={current.id} id={current.id} locked={current.deal_stage === "Ganada" || current.deal_stage === "Perdida" ? stageLabel(current.deal_stage) : ""} version={`${current.updated_at}-${changes}`} onSaved={() => setChanges(n => n + 1)}>
                        <DealEditor key={`deal-${current.id}`} id={current.id} client={detail} version={`${current.updated_at}-${changes}`} editable={!!user && can(user.role, "manageSales")} issuer={user?.name ?? "Equipo Food Solutions"} onChange={() => { setChanges(n => n + 1); void load(); }} />
                      </RequestFollowup>
                    </div>
                  </div>
                </>}
              </section>
            </div>
          </div>
          {user && can(user.role, "editSite") && <><div hidden={view !== "Catálogo"}><CatalogEditor /></div>
            <div hidden={view !== "Contenido"}><ContentEditor /></div></>}
        </div>
      </div>
    </div>
  </main>;
}
