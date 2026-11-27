import { z } from "zod";
export const outcomes = ["Pendiente de evaluación", "Solicitar información", "Preparar muestra", "No continuar"] as const;
export const reviewSchema = z.object({
  reviewer: z.string().trim().min(3).max(120),
  outcome: z.enum(outcomes),
  note: z.string().trim().min(10).max(3000),
  revision: z.string().uuid().nullable(),
}).strict();
export type TechnicalReview = Omit<z.infer<typeof reviewSchema>, "revision"> & { revision: string; updated_at: string };
export type RequestEvent = { id: string; kind: string; detail: string; created_at: string };
