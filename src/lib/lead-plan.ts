import { z } from "zod";
import { buildPlan, PAINS, type PlanInput } from "@/lib/klantplan";

const inputSchema = z.object({
  name: z.string(), sector: z.string(), hasWebsite: z.boolean(),
  pains: z.array(z.enum(PAINS.map(([key]) => key))),
  channels: z.array(z.string()), ai: z.string(),
});
const savedSchema = z.object({
  input: inputSchema,
  plan: z.object({
    steps: z.array(z.object({ d: z.string(), t: z.string(), k: z.array(z.string()) })),
    workflows: z.array(z.tuple([z.string(), z.string(), z.string()])),
    questions: z.array(z.string()), text: z.string(),
  }),
});

/** Store both the editable situation and the complete proposal on the same lead. */
export function createLeadPlan(input: PlanInput) {
  const plan = buildPlan(input);
  return {
    input: { ...input, pains: [...input.pains], channels: [...input.channels] },
    plan: { ...plan, steps: plan.steps.map((step) => ({ ...step })) },
  };
}

export function readLeadPlan(value: unknown) {
  const parsed = savedSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}