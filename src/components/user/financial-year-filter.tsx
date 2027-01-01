"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calendar } from "lucide-react";

export interface FinancialYearFilterOption {
  key: string;
  label: string;
}

interface FinancialYearFilterProps {
  options: FinancialYearFilterOption[];
  selectedKey: string;
  includeAll?: boolean;
  label?: string;
}

/**
 * URL-synced Indian Financial Year selector populated strictly from the
 * employee's date of joining through the current financial year.
 */
export function FinancialYearFilter({
  options,
  selectedKey,
  includeAll = false,
  label = "Financial Year",
}: FinancialYearFilterProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (options.length === 0) {
    return null;
  }

  function handleChange(nextKey: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextKey === "all") {
      params.set("fy", "all");
    } else {
      params.set("fy", nextKey);
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex shrink-0 items-center gap-2">
      <label
        htmlFor="fy-filter"
        className="flex shrink-0 items-center gap-1.5 text-xs font-medium whitespace-nowrap text-slate-500"
      >
        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0B5FFF]" />
        <span className="hidden sm:inline">{label}</span>
      </label>
      <select
        id="fy-filter"
        name="fy"
        value={selectedKey}
        onChange={(e) => handleChange(e.target.value)}
        aria-label={label}
        className="h-11 rounded-lg border border-slate-200 bg-white px-3 pr-7 text-base font-medium whitespace-nowrap text-[#0A2540] shadow-xs transition-colors outline-none focus:border-[#0B5FFF] focus:ring-2 focus:ring-[#0B5FFF]/20 sm:text-sm"
      >
        {includeAll && <option value="all">All Years</option>}
        {options.map((opt) => (
          <option key={opt.key} value={opt.key}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
