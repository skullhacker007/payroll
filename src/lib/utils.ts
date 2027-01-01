import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format minor units (paise for INR, cents for USD) using proper locale grouping.
 * Defaults to Indian Rupee (INR) with en-IN lakh/crore formatting (e.g. ₹1,24,500.00).
 */
export function formatCurrency(minorUnits: number, currency = "INR"): string {
  const safeMinorUnits = Number.isFinite(minorUnits) ? minorUnits : 0;
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeMinorUnits / 100);
}

export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(isoDate));
}

export function formatStatusLabel(status: string): string {
  return status
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
