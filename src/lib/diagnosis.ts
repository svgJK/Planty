/* What a diagnosis looks like, whoever makes it. */
import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).transform((s) => s.slice(0, max));

export const findingSchema = z.object({
  condition: text(120),
  confidence: z.enum(["low", "medium", "high"]),
  evidence: text(600),
  causes: text(600),
  nextSteps: text(600),
  needsExpert: z.boolean(),
});

export const diagnosisSchema = z.object({
  isPlant: z.boolean(),
  findings: z.array(findingSchema).max(8).transform((all) => all.slice(0, 3)),
  steps: z.array(z.object({ instruction: text(400), inDays: z.number().int().min(0).transform((d) => Math.min(60, d)) }))
    .transform((all) => all.slice(0, 8)),
  prevention: z.string().trim().transform((s) => s.slice(0, 1000)),
  followUpEveryDays: z.number().int().transform((d) => Math.min(30, Math.max(2, d))),
});

export type Diagnosis = z.infer<typeof diagnosisSchema>;

/** The same shape, as the JSON Schema the model must follow. */
export const diagnosisJsonSchema = z.toJSONSchema(diagnosisSchema, { io: "input" });
