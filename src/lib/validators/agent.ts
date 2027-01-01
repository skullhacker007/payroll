import { z } from "zod";

export const registerAgentSchema = z.object({
  name: z.string().min(2).max(80),
  role: z.string().min(2).max(80),
  department: z.string().min(2).max(60),
  autonomyLevel: z
    .enum(["supervised", "semi_autonomous", "autonomous"])
    .default("supervised"),
  monthlyBudgetCents: z.number().int().min(0).max(50_000_000),
  agentModel: z.string().min(2).max(100).default("gemini-2.5-pro"),
});

export type RegisterAgentInput = z.infer<typeof registerAgentSchema>;
