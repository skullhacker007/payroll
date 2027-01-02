import { z } from "zod";
import { sanitizePlainText } from "@/server/security/sanitize";

export const uuidParamSchema = z.string().uuid("Invalid record ID");

const cleanText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .transform((v) => sanitizePlainText(v));

export const createEmployeeSchema = z
  .object({
    name: cleanText(2, 80),
    email: z.string().trim().email().max(160).transform((v) => v.toLowerCase()),
    phone: z
      .string()
      .trim()
      .max(30)
      .transform((v) => sanitizePlainText(v))
      .nullable()
      .optional(),
    role: cleanText(2, 80),
    department: cleanText(2, 60),
    clientId: z.string().uuid().nullable().optional(),
    compensationCents: z.number().int().min(0).max(500_000_000),
    status: z
      .enum(["active", "paused", "needs_review", "deactive"])
      .default("active"),
  })
  .strict();

export const updateEmployeeSchema = createEmployeeSchema.partial().strict();

export const createClientSchema = z
  .object({
    name: cleanText(2, 120),
    industry: cleanText(2, 60),
    contactName: cleanText(2, 80),
    contactEmail: z
      .string()
      .trim()
      .email()
      .max(160)
      .transform((v) => v.toLowerCase()),
    contactPhone: z
      .string()
      .trim()
      .max(30)
      .transform((v) => sanitizePlainText(v))
      .nullable()
      .optional(),
    employeeCount: z.number().int().min(1).max(100_000),
    monthlyRetainerCents: z.number().int().min(0).max(500_000_000),
    nextCycleDate: z.string().datetime({ offset: true }).or(z.string().date()),
    slaHealth: z.enum(["healthy", "watch", "at_risk"]).default("healthy"),
    status: z
      .enum(["active", "onboarding", "paused", "deactive"])
      .default("active"),
  })
  .strict();

export const updateClientSchema = createClientSchema.partial().strict();

export const createRequisitionSchema = z
  .object({
    title: cleanText(2, 100),
    department: cleanText(2, 60),
    location: cleanText(2, 100),
    employmentType: z.enum(["Full-Time", "Contract"]).default("Full-Time"),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
    openings: z.number().int().min(1).max(500),
    applicants: z.number().int().min(0).max(50_000).default(0),
    hiringManager: cleanText(2, 80),
    status: z.enum(["open", "closing_soon", "filled"]).default("open"),
  })
  .strict();

export const updateRequisitionSchema = createRequisitionSchema.partial().strict();

export const createCandidateSchema = z
  .object({
    requisitionId: z.string().uuid().nullable().optional(),
    name: cleanText(2, 80),
    roleTitle: cleanText(2, 100),
    department: cleanText(2, 60),
    experienceYears: z.number().int().min(0).max(60),
    expectedCtcAnnualCents: z.number().int().min(0).max(1_000_000_000),
    stage: z
      .enum(["applied", "screening", "interview", "offer", "hired"])
      .default("applied"),
    source: z
      .enum(["Referral", "LinkedIn", "Direct", "Agency"])
      .default("Direct"),
  })
  .strict();

export const updateCandidateSchema = createCandidateSchema.partial().strict();

export const createLeaveRequestSchema = z
  .object({
    workerName: cleanText(2, 80),
    department: cleanText(2, 60),
    leaveType: z.enum(["Earned Leave", "Sick Leave", "Casual Leave"]),
    dateRange: cleanText(3, 80),
    days: z.number().int().min(1).max(90),
    reason: cleanText(2, 240),
  })
  .strict();

export const updateLeaveRequestSchema = z
  .object({
    status: z.enum(["pending", "approved", "declined"]),
  })
  .strict();

export const updateApprovalSchema = z
  .object({
    status: z.enum(["approved", "rejected"]),
  })
  .strict();

const optionalCleanText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => sanitizePlainText(v))
    .nullable()
    .optional();

export const createInvestmentSchema = z
  .object({
    title: cleanText(2, 120),
    category: z
      .enum([
        "equity",
        "working_capital",
        "infrastructure",
        "equipment",
        "operations",
        "other",
      ])
      .default("working_capital"),
    investorName: cleanText(2, 100),
    amountCents: z.number().int().min(0).max(2_000_000_000),
    investedDate: z.string().datetime({ offset: true }).or(z.string().date()),
    notes: optionalCleanText(400),
  })
  .strict();

export const updateInvestmentSchema = createInvestmentSchema.partial().strict();

export const createAssetSchema = z
  .object({
    name: cleanText(2, 120),
    assetClass: z.enum(["computer", "movable", "immovable"]),
    category: cleanText(2, 60),
    serialOrTag: optionalCleanText(80),
    location: optionalCleanText(100),
    assignedTo: optionalCleanText(80),
    purchaseDate: z.string().datetime({ offset: true }).or(z.string().date()),
    purchaseValueCents: z.number().int().min(0).max(2_000_000_000),
    currentValueCents: z.number().int().min(0).max(2_000_000_000).default(0),
    status: z.enum(["active", "in_repair", "retired"]).default("active"),
    notes: optionalCleanText(400),
  })
  .strict();

export const updateAssetSchema = createAssetSchema.partial().strict();

export const createFinanceEntrySchema = z
  .object({
    scope: z.enum(["payroll", "company"]),
    entryType: z.enum([
      "received",
      "paid",
      "pending_receivable",
      "pending_payable",
    ]),
    partyName: cleanText(2, 120),
    clientId: z.string().uuid().nullable().optional(),
    amountCents: z.number().int().min(0).max(2_000_000_000),
    entryDate: z.string().datetime({ offset: true }).or(z.string().date()),
    description: optionalCleanText(300),
    status: z.enum(["open", "settled"]).default("open"),
  })
  .strict();

export const updateFinanceEntrySchema = createFinanceEntrySchema
  .partial()
  .strict();
