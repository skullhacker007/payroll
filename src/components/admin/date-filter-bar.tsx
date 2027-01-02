"use client";

import { useMemo } from "react";
import { Calendar, RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  formatDateFilterLabel,
  getDateFilterPreset,
  getDefaultDateFilter,
  getNormalizedCustomRange,
  type DateFilterMode,
  type DateFilterPreset,
  type DateFilterState,
} from "@/lib/admin-constants";
import { cn } from "@/lib/utils";

interface DateFilterBarProps {
  value: DateFilterState;
  onChange: (next: DateFilterState) => void;
  availableYears: string[];
  availableFys: string[];
  matchedCount: number;
  totalCount: number;
}

const PRESETS: readonly { id: DateFilterPreset; label: string }[] = [
  { id: "all", label: "All Time" },
  { id: "this_month", label: "This Month" },
  { id: "last_month", label: "Last Month" },
  { id: "this_fy", label: "This FY" },
  { id: "last_fy", label: "Last FY" },
];

const MODE_OPTIONS: readonly { value: DateFilterMode; label: string }[] = [
  { value: "all", label: "All Time" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
  { value: "fy", label: "Financial Year" },
  { value: "custom", label: "Custom Range" },
];

export function DateFilterBar({
  value,
  onChange,
  availableYears,
  availableFys,
  matchedCount,
  totalCount,
}: DateFilterBarProps) {
  const activePreset = useMemo<DateFilterPreset | null>(() => {
    for (const preset of PRESETS) {
      const candidate = getDateFilterPreset(preset.id);
      if (candidate.mode !== value.mode) continue;
      if (candidate.mode === "all") return preset.id;
      if (candidate.mode === "month" && candidate.month === value.month) {
        return preset.id;
      }
      if (candidate.mode === "fy" && candidate.fy === value.fy) {
        return preset.id;
      }
    }
    return null;
  }, [value]);

  const activeLabel = useMemo(() => formatDateFilterLabel(value), [value]);
  const isFiltered = value.mode !== "all";
  const hasReversedRange =
    value.mode === "custom" &&
    Boolean(value.from) &&
    Boolean(value.to) &&
    value.from > value.to;
  const normalizedRange = hasReversedRange
    ? getNormalizedCustomRange(value.from, value.to)
    : null;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Preset segmented pills */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0"
          role="group"
          aria-label="Quick date presets"
        >
          <span className="mr-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#0B5FFF] sm:inline-flex">
            <Calendar className="h-4 w-4" aria-hidden="true" />
          </span>
          {PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(getDateFilterPreset(preset.id))}
                className={cn(
                  "min-h-11 shrink-0 whitespace-nowrap rounded-xl px-3.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] sm:min-h-8 sm:rounded-lg sm:px-3",
                  active
                    ? "bg-[#0A2540] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-[#0A2540]"
                )}
              >
                {preset.label}
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={value.mode === "custom"}
            onClick={() => {
              const base = getDefaultDateFilter();
              onChange({
                ...value,
                mode: "custom",
                from: value.from || `${base.month}-01`,
                to: value.to || new Date().toISOString().slice(0, 10),
              });
            }}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] sm:min-h-8 sm:rounded-lg sm:px-3",
              value.mode === "custom"
                ? "bg-[#0B5FFF] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-[#0A2540]"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Custom
          </button>
        </div>

        {/* Active period pill & reset */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#0B5FFF]">
            <span className="truncate">{activeLabel}</span>
            <span className="shrink-0 tabular-nums text-[#0B5FFF]/80">
              · {matchedCount}/{totalCount} entries
            </span>
          </span>
          {isFiltered && (
            <button
              type="button"
              onClick={() => onChange(getDefaultDateFilter())}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200 sm:min-h-8 sm:rounded-lg"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Granular picker row */}
      <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:flex-wrap sm:items-center">
        <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
          <span className="text-xs font-medium text-slate-600">Period</span>
          <select
            aria-label="Date filter period"
            value={value.mode}
            onChange={(e) =>
              onChange({
                ...value,
                mode: e.target.value as DateFilterMode,
              })
            }
            className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-base font-medium text-[#0A2540] transition-colors focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
          >
            {MODE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {value.mode === "month" && (
          <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <span className="text-xs font-medium text-slate-600">Month</span>
            <input
              type="month"
              aria-label="Select month"
              value={value.month}
              onChange={(e) => onChange({ ...value, month: e.target.value })}
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-base text-[#0A2540] transition-colors focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
            />
          </label>
        )}

        {value.mode === "year" && (
          <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <span className="text-xs font-medium text-slate-600">Year</span>
            <select
              aria-label="Select year"
              value={value.year}
              onChange={(e) => onChange({ ...value, year: e.target.value })}
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-base text-[#0A2540] transition-colors focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        )}

        {value.mode === "fy" && (
          <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
            <span className="text-xs font-medium text-slate-600">FY</span>
            <select
              aria-label="Select financial year"
              value={value.fy}
              onChange={(e) => onChange({ ...value, fy: e.target.value })}
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-base text-[#0A2540] transition-colors focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
            >
              {availableFys.map((fy) => (
                <option key={fy} value={fy}>
                  FY {fy}
                </option>
              ))}
            </select>
          </label>
        )}

        {value.mode === "custom" && (
          <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
              <span className="text-xs font-medium text-slate-600">From</span>
              <input
                type="date"
                aria-label="From date"
                value={value.from}
                max={value.to || undefined}
                onChange={(e) => onChange({ ...value, from: e.target.value })}
                className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-base text-[#0A2540] transition-colors focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
              <span className="text-xs font-medium text-slate-600">To</span>
              <input
                type="date"
                aria-label="To date"
                value={value.to}
                min={value.from || undefined}
                onChange={(e) => onChange({ ...value, to: e.target.value })}
                className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/70 px-3 text-base text-[#0A2540] transition-colors focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
            </label>
            {normalizedRange && (
              <span className="text-xs text-amber-700">
                Showing {normalizedRange.from} to {normalizedRange.to}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
