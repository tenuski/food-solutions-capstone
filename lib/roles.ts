import { z } from "zod";

export const roles = ["administrador", "comercial", "tecnico"] as const;
export type Role = typeof roles[number];
export const roleLabels: Record<Role, string> = { administrador: "Administrador", comercial: "Comercial", tecnico: "Área técnica" };
export type SessionUser = { id: string | null; name: string; role: Role };
export const permissions = {
  changeStatus: ["administrador", "comercial"],
  review: ["administrador", "tecnico"],
  editRules: ["administrador", "tecnico"],
  editSite: ["administrador"],
  manageUsers: ["administrador"],
  manageSales: ["administrador", "comercial"],
} as const satisfies Record<string, readonly Role[]>;
export type Permission = keyof typeof permissions;
export function can(role: Role, permission: Permission) {
  return (permissions[permission] as readonly Role[]).includes(role);
}
export const userSchema = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,40}$/),
  name: z.string().trim().min(3).max(120),
  role: z.enum(roles),
  password: z.string().min(10).max(200),
}).strict();
