import { z } from "zod";

export const calculatePayrollLineSchema = z.object({
  workerId: z.string().min(1),
  workerName: z.string().min(1),
  workerType: z.enum(["agent", "human"]),
  grossCents: z.number().int().min(0),
  taxRateBps: z.number().int().min(0).max(6000).default(0),
  deductionsCents: z.number().int().min(0).default(0),
});

export const calculatePayrollRequestSchema = z.object({
  periodLabel: z.string().min(3).max(60),
  currency: z.string().length(3).default("USD"),
  lines: z.array(calculatePayrollLineSchema).min(1),
});

export const approveActionSchema = z.object({
  approvalId: z.string().min(1),
  decision: z.enum(["approved", "rejected"]),
  reviewerNote: z.string().max(400).optional(),
});

export type CalculatePayrollRequest = z.infer<
  typeof calculatePayrollRequestSchema
>;
export type ApproveActionInput = z.infer<typeof approveActionSchema>;
