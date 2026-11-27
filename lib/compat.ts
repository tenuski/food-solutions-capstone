import { z } from "zod";
import { categories, type Brief } from "@/lib/brief";

export const verdicts = ["Favorable", "Con condiciones", "Requiere ensayo"] as const;
export type Verdict = typeof verdicts[number];
export const ruleSchema = z.object({
  application: z.enum(categories),
  keyword: z.string().trim().min(2).max(60),
  phMin: z.number().min(0).max(14).nullable(),
  phMax: z.number().min(0).max(14).nullable(),
  verdict: z.enum(verdicts),
  explanation: z.string().trim().min(10).max(500),
  validatedBy: z.string().trim().max(120),
}).strict().refine(r => r.phMin === null || r.phMax === null || r.phMin <= r.phMax, "El pH mínimo no puede superar al máximo.");
export type Rule = z.infer<typeof ruleSchema> & { id: string };
export type Assessment = { verdict: Verdict | "Sin regla"; reasons: string[]; ruleId: string | null; validatedBy: string };

const plain = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Decision support only: it never replaces the laboratory evaluation. */
export function assess(brief: Pick<Brief, "application" | "flavor" | "ph">, rules: Rule[]): Assessment {
  const flavor = plain(brief.flavor);
  // The most specific (longest) matching keyword wins.
  const rule = rules
    .filter(r => r.application === brief.application && flavor.includes(plain(r.keyword)))
    .sort((a, b) => b.keyword.length - a.keyword.length || a.id.localeCompare(b.id))[0];
  if (!rule) return { verdict: "Sin regla", reasons: ["No hay una regla para este sabor y aplicación. Requiere evaluación técnica."], ruleId: null, validatedBy: "" };
  const reasons = [rule.explanation];
  let verdict: Verdict = rule.verdict;
  if (rule.phMin !== null || rule.phMax !== null) {
    const range = `${rule.phMin ?? 0} a ${rule.phMax ?? 14}`;
    const ph = brief.ph === "" ? null : Number(brief.ph.replace(",", "."));
    if (ph === null) { reasons.push(`Falta el pH. La regla espera un valor de ${range}.`); if (verdict === "Favorable") verdict = "Con condiciones"; }
    else if (ph < (rule.phMin ?? 0) || ph > (rule.phMax ?? 14)) { reasons.push(`El pH ${ph} está fuera del rango ${range}.`); verdict = "Requiere ensayo"; }
    else reasons.push(`El pH ${ph} está dentro del rango ${range}.`);
  }
  return { verdict, reasons, ruleId: rule.id, validatedBy: rule.validatedBy };
}
