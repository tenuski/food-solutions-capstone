import { env } from "cloudflare:workers";
import { can, type Permission, type Role, type SessionUser } from "@/lib/roles";

export function database() {
  if (!env.DB) throw new Error("Local database not configured");
  return env.DB;
}
export function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}
// This access mechanism is intentionally restricted to the local prototype.
export function localOnly(request: Request) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname);
}
export function sameOrigin(request: Request) {
  return localOnly(request) && request.headers.get("origin") === new URL(request.url).origin;
}
export async function body(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new Error("Invalid content type");
  const text = await request.text();
  if (text.length > 16000) throw new Error("Payload too large");
  return JSON.parse(text);
}
export async function hash(value: string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)))).map(v => v.toString(16).padStart(2, "0")).join("");
}
export async function limited(key: string, max: number) {
  const now = Date.now();
  const row = await database().prepare("INSERT INTO rate_limits (key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at < ? THEN 1 ELSE count+1 END, reset_at=CASE WHEN reset_at < ? THEN ? ELSE reset_at END RETURNING count").bind(key, now + 600000, now, now, now + 600000).first<{ count: number }>();
  return !row || row.count > max;
}
export function sessionToken(request: Request) {
  return request.headers.get("cookie")?.match(/(?:^|;\s*)fs_session=([a-f0-9]{64})(?:;|$)/)?.[1];
}
export async function currentUser(request: Request): Promise<SessionUser | null> {
  if (!localOnly(request)) return null;
  const token = sessionToken(request);
  if (!token) return null;
  const row = await database().prepare("SELECT s.token_hash,m.user_id,u.name,u.role,u.active FROM admin_sessions s LEFT JOIN session_users m ON m.token_hash=s.token_hash LEFT JOIN users u ON u.id=m.user_id WHERE s.token_hash=? AND s.expires_at>?").bind(await hash(token), Date.now()).first<{ user_id: string | null; name: string | null; role: Role | null; active: number | null }>();
  if (!row) return null;
  // A session without a linked user was opened with the installation password.
  if (!row.user_id) return { id: null, name: "Administrador de instalación", role: "administrador" };
  return row.active && row.name && row.role ? { id: row.user_id, name: row.name, role: row.role } : null;
}
export async function authenticated(request: Request) {
  return !!await currentUser(request);
}
export async function authorize(request: Request, permission: Permission) {
  const user = await currentUser(request);
  if (!user) return { user: null, error: json({ error: "Acceso no autorizado." }, 401) };
  if (!can(user.role, permission)) return { user: null, error: json({ error: "Su rol no permite esta acción." }, 403) };
  return { user, error: null };
}
export async function passwordHash(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return Array.from(new Uint8Array(bits)).map(v => v.toString(16).padStart(2, "0")).join("");
}
export function cookie(token: string, age: number) {
  return `fs_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}`;
}
export function adminPassword() { return env.LOCAL_ADMIN_PASSWORD; }
