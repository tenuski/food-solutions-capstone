import { z } from "zod";
import { orientation } from "./brief";

const copy = (max: number) => z.string().trim().min(10, "Escriba al menos 10 caracteres.").max(max);
export const siteContentSchema = z.object({
  heroTitle: copy(110),
  heroDescription: copy(400),
  companyTitle: copy(160),
  contactDescription: copy(400),
  guidance: z.object({ Bebidas: copy(800), "Lácteos": copy(800), Helados: copy(800), "Panificación": copy(800) }),
}).strict();
export type SiteContent = z.infer<typeof siteContentSchema>;
export type ContentRecord = { content: SiteContent; revision: string | null };
export const defaultContent: SiteContent = {
  heroTitle: "El sabor natural que su producto necesita.",
  heroDescription: "Creamos perfiles naturales según su matriz, proceso y objetivo sensorial. De la idea técnica a una muestra lista para validar.",
  companyTitle: "Capacidad técnica antes, durante y después de la muestra.",
  contactDescription: "Comparta la aplicación, la matriz y el perfil que busca para preparar su solicitud técnica.",
  guidance: { ...orientation },
};
export const contentUpdateSchema = z.object({ content: siteContentSchema, revision: z.string().uuid().nullable() }).strict();
