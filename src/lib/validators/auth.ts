import { z } from "zod";
import {
  evaluatePassword,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "@/lib/password-policy";
import { sanitizePlainText } from "@/server/security/sanitize";

export const userRoleSchema = z.enum(["admin", "hr", "user"]);
export type UserRole = z.infer<typeof userRoleSchema>;

export function getRoleHomePath(role: UserRole): "/admin" | "/hr" | "/user" {
  if (role === "admin") return "/admin";
  if (role === "hr") return "/hr";
  return "/user";
}

export function isPrivilegedRole(role: UserRole): boolean {
  return role === "admin" || role === "hr";
}

export const COMPANY_OPTIONS = [
  "Dot Phoenix Solutions",
  "Vetanam Payroll Pvt. Ltd.",
  "Aarav Technologies",
  "Deccan FinServe Pvt. Ltd.",
  "Kaveri Cloud Systems",
  "Sahyadri Analytics",
] as const;

export const companySchema = z.enum(COMPANY_OPTIONS, {
  error: "Please select a valid company",
});
export type CompanyName = z.infer<typeof companySchema>;

const safeText = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`)
    .regex(
      /^[a-zA-Z0-9\s.,'&/-]+$/,
      `${label} contains invalid characters`
    )
    .transform((v) => sanitizePlainText(v));

const strongPasswordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(MAX_PASSWORD_LENGTH, "Password is too long");

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "mailinator.com",
  "tempmail.com",
  "10minutemail.com",
  "guerrillamail.com",
  "yopmail.com",
  "throwawaymail.com",
  "trashmail.com",
  "fakeinbox.com",
]);

export const strictEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email address is too long")
  .email("Please enter a valid work email address")
  .refine((email) => !email.includes(".."), "Please enter a valid email address")
  .refine((email) => {
    const [local = "", domain = ""] = email.split("@");
    if (!local || local.startsWith(".") || local.endsWith(".")) return false;
    const labels = domain.split(".");
    if (labels.length < 2) return false;
    const tld = labels[labels.length - 1] ?? "";
    return /^[a-z]{2,}$/.test(tld);
  }, "Please enter a valid email address")
  .refine((email) => {
    const domain = email.split("@")[1] ?? "";
    return !DISPOSABLE_EMAIL_DOMAINS.has(domain);
  }, "Disposable email addresses are not allowed");

export const sendOtpSchema = z
  .object({
    email: strictEmailSchema,
    company: companySchema,
  })
  .strict();

export const verifyOtpSchema = z
  .object({
    email: strictEmailSchema,
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Please enter the 6-digit verification code"),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254)
      .email("Please enter a valid work email address"),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(128, "Password is too long"),
    role: userRoleSchema,
    adminAccessKey: z.string().min(1).max(256).optional(),
    adminSlug: z.string().min(1).max(128).optional(),
  })
  .strict();

export const registerSchema = z
  .object({
    name: safeText(2, 80, "Full name"),
    email: strictEmailSchema,
    company: companySchema,
    password: strongPasswordSchema,
    verificationToken: z
      .string()
      .min(16, "Please verify your email address first")
      .max(512),
    department: safeText(2, 60, "Department").optional(),
    role: userRoleSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    const result = evaluatePassword(data.password, {
      email: data.email,
      name: data.name,
    });
    if (!result.valid && result.firstError) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: result.firstError,
      });
    }
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
