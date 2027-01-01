import { z } from "zod";
import { sanitizePlainText } from "@/server/security/sanitize";

const safeField = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .regex(/^[a-zA-Z0-9\s.,'&/_-]+$/, "Field contains invalid characters")
    .transform((v) => sanitizePlainText(v));

export const registerAgentSchema = z
  .object({
    name: safeField(2, 80),
    role: safeField(2, 80),
    department: safeField(2, 60),
    autonomyLevel: z
      .enum(["supervised", "semi_autonomous", "autonomous"])
      .default("supervised"),
    monthlyBudgetCents: z.number().int().min(0).max(50_000_000),
    agentModel: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[a-zA-Z0-9._-]+$/, "Invalid model identifier")
      .default("gemini-2.5-pro"),
  })
  .strict();

export type RegisterAgentInput = z.infer<typeof registerAgentSchema>;
