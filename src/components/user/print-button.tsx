"use client";

import { Printer } from "lucide-react";
import { cn } from "@/lib/utils";

interface PrintButtonProps {
  label?: string;
  className?: string;
}

export function PrintButton({
  label = "Print / Save PDF",
  className,
}: PrintButtonProps) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#0A2540] px-4 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#0B5FFF] print:hidden",
        className
      )}
    >
      <Printer className="h-4 w-4 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
