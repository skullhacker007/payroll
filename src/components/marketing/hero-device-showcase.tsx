import {
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  Search,
  ShieldCheck,
} from "lucide-react";
import { TulaMark } from "@/components/brand/vetanam-logo";
import { formatCurrency } from "@/lib/utils";
import {
  CURRENT_PAYROLL_CALC,
  EMPLOYEE_PAYSLIPS,
  LATEST_PAID_EMPLOYEE_PAYSLIP,
  MOCK_PAYROLL_RUNS,
} from "@/server/services/mock-data";

/**
 * Sleek, realistic Space-Black Laptop + Titanium Smartphone showcase.
 * Thin dark glass bezels, Dynamic Island, hairline tables, and zero bulky borders.
 * All figures are derived dynamically from mock-data.ts.
 */
export function HeroDeviceShowcase() {
  const gross = CURRENT_PAYROLL_CALC.grossTotalCents || 1;
  const netPct = Math.round((CURRENT_PAYROLL_CALC.netTotalCents / gross) * 100);
  const tdsPct = Math.round((CURRENT_PAYROLL_CALC.taxTotalCents / gross) * 100);
  const statEnd = Math.min(100, netPct + tdsPct);

  const empGross = LATEST_PAID_EMPLOYEE_PAYSLIP.grossCents || 1;
  const empNetPct = Math.round(
    (LATEST_PAID_EMPLOYEE_PAYSLIP.netCents / empGross) * 100
  );
  const empTdsPct = Math.round(
    (LATEST_PAID_EMPLOYEE_PAYSLIP.tdsCents / empGross) * 100
  );
  const empStatEnd = Math.min(100, empNetPct + empTdsPct);

  return (
    <>
      {/* Mobile: Single clean summary card */}
      <div className="mx-auto w-full min-w-0 max-w-md overflow-hidden rounded-2xl bg-white text-[#0A2540] shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)] ring-1 ring-white/15 sm:hidden">
        <div className="flex items-center justify-between gap-2 bg-[#0A1142] px-4 py-2.5 text-white">
          <div className="flex min-w-0 items-center gap-1.5">
            <TulaMark className="h-4 w-4 shrink-0 text-blue-400" />
            <span className="text-[11px] font-extrabold tracking-[0.12em]">
              VETANAM
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Balanced
          </span>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Net Payout</p>
              <p className="mt-0.5 truncate font-mono text-lg font-extrabold tabular-nums text-[#0A2540]">
                {formatCurrency(CURRENT_PAYROLL_CALC.netTotalCents)}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                Variance ₹0.00 · FY 2026-27
              </p>
            </div>
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(#10B981 0% ${netPct}%, #0B5FFF ${netPct}% ${statEnd}%, #F59E0B ${statEnd}% 100%)`,
              }}
            >
              <div className="flex h-10 w-10 flex-col items-center justify-center rounded-full bg-white text-center">
                <span className="font-mono text-[10px] font-extrabold tabular-nums text-[#0A2540]">
                  {netPct}%
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 border-y border-slate-100 py-2.5">
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[10px] font-medium text-slate-500">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B5FFF]" />
                TDS Withheld
              </p>
              <p className="mt-0.5 truncate font-mono text-xs font-bold tabular-nums text-[#0A2540]">
                {formatCurrency(CURRENT_PAYROLL_CALC.taxTotalCents)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[10px] font-medium text-slate-500">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                EPF &amp; PT
              </p>
              <p className="mt-0.5 truncate font-mono text-xs font-bold tabular-nums text-[#0A2540]">
                {formatCurrency(CURRENT_PAYROLL_CALC.deductionsTotalCents)}
              </p>
            </div>
          </div>

          <div className="mt-1 divide-y divide-slate-100">
            {MOCK_PAYROLL_RUNS.map((run) => (
              <div
                key={run.id}
                className="flex items-center justify-between gap-2 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#0A2540]">
                    {run.periodLabel}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {run.workerCount} workers
                  </p>
                </div>
                <div className="shrink-0 text-right tabular-nums">
                  <p className="font-mono text-xs font-semibold text-[#0A2540]">
                    {formatCurrency(run.grossTotalCents)}
                  </p>
                  <p className="font-mono text-[10px] text-emerald-600">
                    Net {formatCurrency(run.netTotalCents)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-400">
            <span>New Tax Regime</span>
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
              NEFT / RTGS / IMPS Ready
            </span>
          </div>
        </div>
      </div>

      {/* Tablet & Desktop: Space-Black MacBook + Titanium Smartphone */}
      <div className="mx-auto hidden w-full min-w-0 max-w-[760px] flex-row items-end gap-5 sm:flex">
      {/* Space-Black MacBook-Style Laptop */}
      <div className="w-full min-w-0 flex-1">
        <div className="mx-2 rounded-t-[14px] bg-[#0B0F1A] p-[6px] pb-[5px] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.85)] ring-1 ring-white/15 sm:mx-2.5 sm:p-[7px] sm:pb-[6px]">
          {/* Subtle Camera Notch */}
          <div className="mb-1 flex justify-center">
            <span className="h-1 w-8 rounded-full bg-white/10" />
          </div>

          <div className="overflow-hidden rounded-[6px] bg-white">
            {/* App Topbar */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#0A1142] px-3 py-1.5 text-white">
              <div className="flex shrink-0 items-center gap-1.5">
                <TulaMark className="h-3.5 w-3.5 text-blue-400" />
                <span className="text-[9.5px] font-extrabold tracking-[0.12em]">
                  VETANAM
                </span>
              </div>
              <div className="hidden items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-0.5 text-[7.5px] text-slate-300 sm:flex">
                <Search className="h-2.5 w-2.5" />
                <span>Search employees, runs...</span>
              </div>
              <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0B5FFF] text-[8px] font-bold">
                A
              </div>
            </div>

            {/* App Body */}
            <div className="grid min-h-[260px] grid-cols-12 bg-white text-[#0A2540] sm:min-h-[296px] lg:min-h-[312px]">
              {/* Compact Real Sidebar */}
              <div className="col-span-3 hidden border-r border-slate-100 bg-slate-50/50 p-2 md:flex md:flex-col md:gap-0.5">
                <div className="flex items-center gap-1.5 rounded-md bg-blue-50/90 px-2 py-1.5 text-[8.5px] font-semibold text-[#0B5FFF]">
                  <LayoutDashboard className="h-3 w-3 shrink-0" />
                  Payroll
                </div>
                <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[8.5px] font-medium text-slate-500">
                  <ShieldCheck className="h-3 w-3 shrink-0" />
                  EPF &amp; ESI
                </div>
                <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[8.5px] font-medium text-slate-500">
                  <FileText className="h-3 w-3 shrink-0" />
                  TDS / Form 16
                </div>
                <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[8.5px] font-medium text-slate-500">
                  <FileSpreadsheet className="h-3 w-3 shrink-0" />
                  Ledger
                </div>
              </div>

              {/* Main Workspace */}
              <div className="@container col-span-12 flex min-w-0 flex-col justify-between p-3 sm:p-3.5 md:col-span-9">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold tracking-tight text-[#0A2540]">
                        Pay Summary
                      </p>
                      <p className="truncate text-[8px] text-slate-400">
                        Balanced ledger · Variance ₹0.00
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[7.5px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Balanced
                    </span>
                  </div>

                  {/* Clean KPI Row (Hairline, not bulky boxes) */}
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2 border-y border-slate-100 py-2 @sm:grid-cols-3">
                    <div className="col-span-2 min-w-0 @sm:col-span-1">
                      <p className="flex items-center gap-1 text-[7px] font-medium text-slate-400">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                        Net Payout
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[9.5px] font-bold tabular-nums text-[#0A2540]">
                        {formatCurrency(CURRENT_PAYROLL_CALC.netTotalCents)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-[7px] font-medium text-slate-400">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0B5FFF]" />
                        TDS Withheld
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[9.5px] font-bold tabular-nums text-[#0A2540]">
                        {formatCurrency(CURRENT_PAYROLL_CALC.taxTotalCents)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-[7px] font-medium text-slate-400">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        EPF &amp; PT
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[9.5px] font-bold tabular-nums text-[#0A2540]">
                        {formatCurrency(CURRENT_PAYROLL_CALC.deductionsTotalCents)}
                      </p>
                    </div>
                  </div>

                  {/* Hairline Table + Crisp Donut */}
                  <div className="mt-3 grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                    <div className="divide-y divide-slate-100 sm:col-span-7">
                      {MOCK_PAYROLL_RUNS.map((run) => (
                        <div
                          key={run.id}
                          className="flex items-center justify-between gap-2 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[9px] font-semibold text-[#0A2540]">
                              {run.periodLabel}
                            </p>
                            <p className="text-[7.5px] text-slate-400">
                              {run.workerCount} workers
                            </p>
                          </div>
                          <div className="shrink-0 text-right tabular-nums">
                            <p className="font-mono text-[8.5px] font-semibold text-[#0A2540]">
                              {formatCurrency(run.grossTotalCents)}
                            </p>
                            <p className="font-mono text-[7.5px] text-emerald-600">
                              Net {formatCurrency(run.netTotalCents)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col items-center sm:col-span-5">
                      <div
                        className="flex h-[88px] w-[88px] items-center justify-center rounded-full lg:h-[96px] lg:w-[96px]"
                        style={{
                          background: `conic-gradient(#10B981 0% ${netPct}%, #0B5FFF ${netPct}% ${statEnd}%, #F59E0B ${statEnd}% 100%)`,
                        }}
                      >
                        <div className="flex h-14 w-14 flex-col items-center justify-center rounded-full bg-white text-center lg:h-16 lg:w-16">
                          <span className="text-[6.5px] font-semibold uppercase tracking-wide text-slate-400">
                            Net
                          </span>
                          <span className="font-mono text-[10px] font-extrabold tabular-nums text-[#0A2540]">
                            {netPct}%
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-2.5 text-[7px] font-medium text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Net
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#0B5FFF]" />
                          TDS
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          EPF/PT
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subtle Real Footer Row */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[7.5px] text-slate-400">
                  <span>FY 2026-27 · New Tax Regime</span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                    <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />
                    NEFT / RTGS / IMPS Ready
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sleek Metallic Laptop Base (stays flush inside container width) */}
        <div className="relative w-full h-2.5 rounded-b-lg bg-gradient-to-b from-slate-300 via-slate-400 to-slate-500 shadow-xl ring-1 ring-white/20">
          <div className="mx-auto h-1 w-16 rounded-b bg-slate-700/40" />
        </div>
      </div>

      {/* Sleek Titanium Smartphone (iPhone-style thin dark bezel + Dynamic Island) */}
      <div className="mx-auto flex w-full max-w-[184px] shrink-0 flex-col overflow-hidden rounded-[26px] bg-[#0B0F1A] p-[4px] shadow-[0_28px_60px_-14px_rgba(0,0,0,0.85)] ring-1 ring-white/20 sm:mx-0 sm:min-h-[296px] sm:w-[144px] lg:min-h-[310px] lg:w-[152px]">
        <div className="flex flex-1 flex-col overflow-hidden rounded-[22px] bg-white">
          {/* Status Bar + Dynamic Island */}
          <div className="flex items-center justify-between px-3 pt-1.5 pb-1 text-[6.5px] font-bold text-[#0A2540]">
            <span>9:41</span>
            <span className="h-2.5 w-10 rounded-full bg-[#0B0F1A]" />
            <span className="text-[6px] font-semibold text-slate-500">5G</span>
          </div>

          <div className="flex flex-1 flex-col justify-between px-2.5 pb-2.5 pt-1 text-[#0A2540]">
            <div>
              <div className="flex items-center justify-between pb-1.5">
                <span className="text-[9.5px] font-bold tracking-tight">
                  My Pay
                </span>
                <TulaMark className="h-3.5 w-3.5 text-[#0B5FFF]" />
              </div>

              {/* Clean Segmented Tabs */}
              <div className="flex gap-2.5 border-b border-slate-100 pb-1 text-[7px] font-semibold">
                <span className="border-b-[1.5px] border-[#0B5FFF] pb-0.5 text-[#0B5FFF]">
                  Pay
                </span>
                <span className="text-slate-400">Payslips</span>
                <span className="text-slate-400">Tax</span>
              </div>

              {/* Donut + Take Home */}
              <div className="mt-2.5 flex items-center gap-2">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                  style={{
                    background: `conic-gradient(#10B981 0% ${empNetPct}%, #0B5FFF ${empNetPct}% ${empStatEnd}%, #F59E0B ${empStatEnd}% 100%)`,
                  }}
                >
                  <div className="h-5.5 w-5.5 rounded-full bg-white" />
                </div>
                <div className="min-w-0">
                  <p className="text-[6.5px] font-medium text-slate-400">
                    Take Home
                  </p>
                  <p className="truncate font-mono text-[9.5px] font-extrabold tabular-nums text-emerald-700">
                    {formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.netCents)}
                  </p>
                  <p className="truncate font-mono text-[6.5px] tabular-nums text-slate-500">
                    Gross {formatCurrency(LATEST_PAID_EMPLOYEE_PAYSLIP.grossCents)}
                  </p>
                </div>
              </div>

              {/* Hairline Statement List */}
              <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                <p className="pt-2 pb-1 text-[6.5px] font-bold uppercase tracking-wider text-slate-400">
                  Statements
                </p>
                {EMPLOYEE_PAYSLIPS.slice(1, 4).map((ps) => (
                  <div
                    key={ps.id}
                    className="flex items-center justify-between gap-1 py-1.5 text-[7px]"
                  >
                    <span className="truncate text-slate-600">{ps.period}</span>
                    <span className="shrink-0 font-mono font-semibold tabular-nums text-[#0A2540]">
                      {formatCurrency(ps.netCents)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-2 space-y-1.5">
              <p className="flex items-center justify-center gap-1 text-[6.5px] font-medium text-emerald-600">
                <CheckCircle2 className="h-2.5 w-2.5" />
                NEFT / IMPS Verified
              </p>
              <div className="rounded-lg bg-[#0B5FFF] py-1.5 text-center text-[7.5px] font-semibold text-white">
                View Payslips
              </div>
            </div>
          </div>

          {/* Home Indicator Bar */}
          <div className="flex justify-center pb-1.5">
            <span className="h-0.5 w-10 rounded-full bg-slate-300" />
          </div>
        </div>
      </div>
      </div>
    </>
  );
}
