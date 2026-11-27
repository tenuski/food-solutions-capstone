"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { roleLabels, roles, type Role } from "@/lib/roles";

type Row = { id: string; username: string; name: string; role: Role; active: number };

export function UsersPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(init?: RequestInit) {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/users", init);
      const data = await response.json() as { error?: string; users?: Row[] };
      if (!response.ok) throw new Error(data.error);
      if (data.users) setRows(data.users);
      return true;
    } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); }
  }
  useEffect(() => { void send(); }, []);
  const json = (method: string, value: unknown) => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) });
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = e.currentTarget;
    if (await send(json("POST", Object.fromEntries(new FormData(target))))) { target.reset(); await send(); }
  }
  return <section aria-label="Usuarios">
    <ul>{rows.map(u => <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><span><strong>{u.name}</strong> · {u.username} · {roleLabels[u.role]} · {u.active ? "Activo" : "Inactivo"}</span><Button variant="outline" disabled={busy} onClick={async () => { if (await send(json("PATCH", { id: u.id, active: !u.active }))) await send(); }}>{u.active ? "Desactivar" : "Activar"}</Button></li>)}</ul>
    <form onSubmit={add} className="brief-fields">
      <label>Nombre completo<input name="name" required minLength={3} maxLength={120} /></label>
      <label>Usuario<input name="username" required minLength={3} maxLength={40} autoComplete="off" /></label>
      <label>Contraseña (10 o más)<input name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" /></label>
      <label>Rol<select name="role">{roles.map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}</select></label>
      <Button disabled={busy}>Crear usuario</Button>
    </form>
    {error && <p role="alert" className="brief-error">{error}</p>}
  </section>;
}
