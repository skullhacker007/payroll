"use client";

import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { SalaryRangeBucket } from "@/types/domain";

interface SalaryRangeChartProps {
  all: SalaryRangeBucket[];
  payroll: SalaryRangeBucket[];
  phoenix: SalaryRangeBucket[];
  defaultScope?: "all" | "payroll" | "phoenix";
  scope?: "all" | "payroll" | "phoenix";
  onScopeChange?: (scope: "all" | "payroll" | "phoenix") => void;
  hideScopeToggle?: boolean;
  title?: string;
}

export function SalaryRangeChart({
  all,
  payroll,
  phoenix,
  defaultScope = "all",
  scope: controlledScope,
  onScopeChange,
  hideScopeToggle = false,
  title = "Salary Range Breakdown",
}: SalaryRangeChartProps) {
  const [internalScope, setInternalScope] = useState<"all" | "payroll" | "phoenix">(defaultScope);
  const scope = controlledScope ?? internalScope;
  const setScope = onScopeChange ?? setInternalScope;

  const buckets =
    scope === "payroll" ? payroll : scope === "phoenix" ? phoenix : all;
  const maxCount = Math.max(...buckets.map((b) => b.count), 1);
  const totalEmployees = buckets.reduce((sum, b) => sum + b.count, 0);
  const totalMonthlyCents = buckets.reduce(
    (sum, b) => sum + b.totalMonthlyCents,
    0
  );

  return (
    <Card className="rounded-2xl border-slate-200/90">
      <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <BarChart3 className="h-4 w-4 shrink-0 text-[#0B5FFF]" aria-hidden="true" />
          <CardTitle className="truncate">{title}</CardTitle>
          <Badge variant="neutral">{totalEmployees} staff</Badge>
        </div>

        {!hideScopeToggle && (
          <div className="flex gap-1 self-start rounded-xl bg-slate-100 p-1 sm:self-auto">
            {(
              [
                { id: "phoenix", label: "Phoenix" },
                { id: "payroll", label: "Payroll" },
                { id: "all", label: "All" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScope(item.id)}
                className={`min-h-9 rounded-lg px-3 text-xs font-medium transition-colors sm:min-h-7 ${
                  scope === item.id
                    ? "bg-white text-[#0A2540] shadow-xs"
                    : "text-slate-600 hover:text-[#0A2540]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-3.5">
        {buckets.map((bucket) => {
          const widthPct =
            bucket.count > 0 ? Math.max(8, Math.round((bucket.count / maxCount) * 100)) : 0;
          return (
            <div key={bucket.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0 truncate font-medium text-[#0A2540]">
                  {bucket.label}
                </span>
                <div className="flex shrink-0 items-center gap-3 tabular-nums">
                  <span className="font-mono font-semibold text-[#0A2540]">
                    {bucket.count} ({bucket.sharePct}%)
                  </span>
                  <span className="hidden font-mono text-slate-500 sm:inline">
                    {formatCurrency(bucket.totalMonthlyCents)}/mo
                  </span>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    bucket.id === "gt-1.5l"
                      ? "bg-[#0A2540]"
                      : bucket.id === "1l-1.5l"
                        ? "bg-indigo-600"
                        : "bg-[#0B5FFF]"
                  }`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}

        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
          <span className="text-slate-500">Monthly Salary Total</span>
          <span className="font-mono font-semibold text-[#0A2540] tabular-nums">
            {formatCurrency(totalMonthlyCents)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
