import { cn } from "@/lib/utils";

interface VetanamLogoProps {
  /** Use "light" on dark navy backgrounds, "dark" on white/light backgrounds */
  tone?: "dark" | "light";
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Custom geometric Tula (balance scale) emblem symbolizing fair,
 * precise, double-entry balanced payroll. Transparent (no background).
 */
export function TulaMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top finial / pivot */}
      <circle cx="16" cy="5.5" r="2" fill="currentColor" />
      {/* Central pillar */}
      <path
        d="M16 7.5V24.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Balance beam */}
      <path
        d="M6.5 10.5H25.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Left pan strings & bowl */}
      <path
        d="M7.5 10.5L4.5 18.5H10.5L7.5 10.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M3.8 18.5C4.5 20.6 10.5 20.6 11.2 18.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Right pan strings & bowl */}
      <path
        d="M24.5 10.5L21.5 18.5H27.5L24.5 10.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M20.8 18.5C21.5 20.6 27.5 20.6 28.2 18.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Base pedestal */}
      <path
        d="M11 25.5H21"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M13 23.2H19"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VetanamLogo({
  tone = "dark",
  subtitle,
  size = "md",
  className,
}: VetanamLogoProps) {
  const svgSize =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";
  const titleSize =
    size === "sm"
      ? "text-sm"
      : size === "lg"
        ? "text-xl"
        : "text-base";

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <TulaMark
        className={cn(
          "shrink-0",
          svgSize,
          tone === "light" ? "text-blue-400" : "text-[#0B5FFF]"
        )}
      />
      <span className="leading-tight">
        <span
          className={cn(
            "block font-extrabold tracking-[0.08em]",
            titleSize,
            tone === "light" ? "text-white" : "text-[#0A2540]"
          )}
        >
          VETANAM
        </span>
        {subtitle && (
          <span
            className={cn(
              "block text-[10px] font-semibold uppercase tracking-[0.14em]",
              tone === "light" ? "text-slate-300" : "text-slate-500"
            )}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
