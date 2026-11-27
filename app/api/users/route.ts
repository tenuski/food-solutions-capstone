import { authorize, body, database, json, passwordHash, sameOrigin } from "@/lib/local-server";
import { userSchema } from "@/lib/roles";

export async function GET(request: Request) {
  try {
    const access = await authorize(request, "manageUsers");
    if (access.error) return access.error;
    const result = await database().prepare("SELECT id,username,name,role,active FROM users ORDER BY name").all();
    return json({ users: result.results });
  } catch { return json({ error: "No se pudieron consultar los usuarios." }, 503); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  try {
    const access = await authorize(request, "manageUsers");
    if (access.error) return access.error;
    const parsed = userSchema.safeParse(await body(request));
    if (!parsed.success) return json({ error: "Revise los datos: usuario de 3 a 40 caracteres y contraseña de 10 o más." }, 400);
    const { username, name, role, password } = parsed.data;
    const salt = crypto.randomUUID();
    const result = await database().prepare("INSERT OR IGNORE INTO users (id,username,name,role,salt,password_hash,active,created_at) VALUES (?,?,?,?,?,?,1,?)").bind(crypto.randomUUID(), username, name, role, salt, await passwordHash(password, salt), new Date().toISOString()).run();
    return result.meta.changes ? json({ ok: true }, 201) : json({ error: "Ese usuario ya existe." }, 409);
  } catch { return json({ error: "No se pudo crear el usuario." }, 503); }
}
export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return json({ error: "Origen no permitido." }, 403);
  try {
    const access = await authorize(request, "manageUsers");
    if (access.error) return access.error;
    const input = await body(request);
    if (typeof input.id !== "string" || typeof input.active !== "boolean") return json({ error: "Datos no válidos." }, 400);
    if (input.id === access.user.id && !input.active) return json({ error: "No puede desactivar su propia cuenta." }, 400);
    const result = await database().prepare("UPDATE users SET active=? WHERE id=?").bind(input.active ? 1 : 0, input.id).run();
    return result.meta.changes ? json({ ok: true }) : json({ error: "Usuario no encontrado." }, 404);
  } catch { return json({ error: "No se pudo actualizar el usuario." }, 503); }
}
