"use client";

import { useState } from "react";
import { ArrowUpRight, Boxes, Plus, Users, Wallet, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type {
  FinanceEntryRecord,
  OwnerFinancialSummary,
  SalaryRangeBucket,
} from "@/types/domain";
import { SalaryRangeChart } from "./salary-range-chart";

interface AdminOutflowPanelProps {
  ownerSummary: OwnerFinancialSummary;
  financeEntries: FinanceEntryRecord[];
  salaryRanges: {
    all: SalaryRangeBucket[];
    payroll: SalaryRangeBucket[];
    phoenix: SalaryRangeBucket[];
  };
}

type PaidCategory = "Payrolls" | "Assets" | "Salaries" | "Maintenance";

export function AdminOutflowPanel({
  ownerSummary: s,
  financeEntries,
  salaryRanges,
}: AdminOutflowPanelProps) {
  const [extraPaid, setExtraPaid] = useState<
    { id: string; category: PaidCategory; amountCents: number }[]
  >([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newCategory, setNewCategory] = useState<PaidCategory>("Maintenance");
  const [newAmount, setNewAmount] = useState("");

  const safeNum = (val: unknown) =>
    typeof val === "number" && Number.isFinite(val) ? val : 0;

  const extraTotalCents = extraPaid.reduce((sum, item) => sum + item.amountCents, 0);
  const totalPaidCents =
    safeNum(s.companyPaidCents) + safeNum(s.payrollPaidCents) + extraTotalCents;

  const paidByCategory = new Map<PaidCategory, number>([
    ["Payrolls", 0],
    ["Assets", 0],
    ["Salaries", 0],
    ["Maintenance", 0],
  ]);

  for (const entry of financeEntries) {
    if (entry.entryType !== "paid") continue;
    const text = `${entry.partyName} ${entry.description ?? ""}`;
    let cat: PaidCategory = "Salaries";
    if (entry.scope === "payroll") {
      cat = "Payrolls";
    } else if (/asset|laptop|hardware|furniture/i.test(text)) {
      cat = "Assets";
    } else if (/maint|rent|utilit|repair/i.test(text)) {
      cat = "Maintenance";
    }
    paidByCategory.set(
      cat,
      (paidByCategory.get(cat) ?? 0) + safeNum(entry.amountCents)
    );
  }
  for (const item of extraPaid) {
    paidByCategory.set(
      item.category,
      (paidByCategory.get(item.category) ?? 0) + item.amountCents
    );
  }

  const paidCategories: {
    name: PaidCategory;
    amountCents: number;
    icon: typeof Wallet;
    accent: string;
  }[] = [
    {
      name: "Payrolls",
      amountCents: paidByCategory.get("Payrolls") ?? 0,
      icon: Wallet,
      accent: "bg-blue-50 text-[#0B5FFF]",
    },
    {
      name: "Assets",
      amountCents: paidByCategory.get("Assets") ?? 0,
      icon: Boxes,
      accent: "bg-indigo-50 text-indigo-700",
    },
    {
      name: "Salaries",
      amountCents: paidByCategory.get("Salaries") ?? 0,
      icon: Users,
      accent: "bg-amber-50 text-amber-800",
    },
    {
      name: "Maintenance",
      amountCents: paidByCategory.get("Maintenance") ?? 0,
      icon: Wrench,
      accent: "bg-rose-50 text-rose-700",
    },
  ];

  const handleAdd = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = Number.parseFloat(newAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    setExtraPaid((prev) => [
      ...prev,
      {
        id: `out-${Date.now()}`,
        category: newCategory,
        amountCents: Math.round(parsed * 100),
      },
    ]);
    setNewAmount("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {paidCategories.map(({ name, amountCents, icon: Icon, accent }) => (
          <div
            key={name}
            className="rounded-2xl border border-slate-200/90 bg-white p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-medium text-black">{name}</p>
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${accent}`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 truncate text-lg font-semibold text-black tabular-nums">
              {formatCurrency(amountCents)}
            </p>
            <p className="mt-1 text-xs text-black">Outflow category</p>
          </div>
        ))}
      </div>

      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-rose-700"
              aria-hidden="true"
            />
            <CardTitle className="truncate">Total Money Paid</CardTitle>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="danger" className="tabular-nums">
              {formatCurrency(totalPaidCents)}
            </Badge>
            <button
              type="button"
              onClick={() => setShowAdd((prev) => !prev)}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#0A2540] px-3 text-xs font-medium text-white transition-colors hover:bg-[#133558] sm:min-h-8 sm:rounded-lg"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add
            </button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {showAdd ? (
            <form
              onSubmit={handleAdd}
              className="grid gap-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5 sm:grid-cols-[minmax(0,1fr)_12rem_auto]"
            >
              <select
                aria-label="Expense category"
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as PaidCategory)
                }
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-base text-black focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              >
                <option value="Payrolls">Payrolls</option>
                <option value="Assets">Assets</option>
                <option value="Salaries">Salaries</option>
                <option value="Maintenance">Maintenance</option>
              </select>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                placeholder="Amount (₹)"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-black placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none sm:min-h-9 sm:rounded-lg sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-700 sm:min-h-9 sm:rounded-lg"
              >
                Save
              </button>
            </form>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-slate-200/80 bg-slate-50/80 text-xs font-semibold text-black">
                  <th scope="col" className="px-4 py-2.5">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paidCategories.map(({ name, amountCents, icon: Icon, accent }) => (
                  <tr key={name} className="bg-white">
                    <td className="px-4 py-3 font-medium text-black">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${accent}`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 truncate">{name}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-black tabular-nums">
                      {formatCurrency(amountCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200/80 bg-slate-50/70">
                  <td className="px-4 py-3 text-sm font-semibold text-black">
                    Total ({paidCategories.length})
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold text-rose-700 tabular-nums">
                    {formatCurrency(totalPaidCents)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      <SalaryRangeChart
        all={salaryRanges.all}
        payroll={salaryRanges.payroll}
        phoenix={salaryRanges.phoenix}
        defaultScope="phoenix"
        title="Salary Distribution by Band"
      />
    </div>
  );
}
