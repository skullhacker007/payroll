import { z } from "zod";
import { sanitizePlainText } from "@/server/security/sanitize";

const safeId = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, "Identifier contains invalid characters");

const safeLabel = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .transform((v) => sanitizePlainText(v));

export const calculatePayrollLineSchema = z
  .object({
    workerId: safeId,
    workerName: safeLabel(1, 80),
    workerType: z.enum(["agent", "human"]),
    grossCents: z.number().int().min(0).max(1_000_000_000),
    taxRateBps: z.number().int().min(0).max(6000).default(0),
    deductionsCents: z.number().int().min(0).max(1_000_000_000).default(0),
  })
  .strict();

export const calculatePayrollRequestSchema = z
  .object({
    periodLabel: safeLabel(3, 60),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO code")
      .default("USD"),
    lines: z.array(calculatePayrollLineSchema).min(1).max(500),
  })
  .strict();

export const approveActionSchema = z
  .object({
    approvalId: safeId,
    decision: z.enum(["approved", "rejected"]),
    reviewerNote: safeLabel(0, 400).optional(),
  })
  .strict();

export type CalculatePayrollRequest = z.infer<
  typeof calculatePayrollRequestSchema
>;
export type ApproveActionInput = z.infer<typeof approveActionSchema>;
