import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  MOCK_LEDGER_ENTRIES,
  MOCK_PAYROLL_RUNS,
} from "@/server/services/mock-data";

export default function PayrollRunsPage() {
  const debitTotal = MOCK_LEDGER_ENTRIES.filter(
    (entry) => entry.entryType === "debit"
  ).reduce((sum, entry) => sum + entry.amountCents, 0);
  const creditTotal = MOCK_LEDGER_ENTRIES.filter(
    (entry) => entry.entryType === "credit"
  ).reduce((sum, entry) => sum + entry.amountCents, 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Payroll Runs &amp; Ledger
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Deterministic gross-to-net calculations backed by an immutable
          double-entry journal ledger.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scheduled &amp; Completed Runs</CardTitle>
          <Badge variant="neutral">{MOCK_PAYROLL_RUNS.length} runs</Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Period</th>
                <th className="px-5 py-3">Pay Date</th>
                <th className="px-5 py-3">Workers</th>
                <th className="px-5 py-3 text-right">Gross</th>
                <th className="px-5 py-3 text-right">Tax Withheld</th>
                <th className="px-5 py-3 text-right">Net Payout</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MOCK_PAYROLL_RUNS.map((run) => (
                <tr key={run.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5 font-medium text-slate-900">
                    {run.periodLabel}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {formatDate(run.payDate)}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {run.workerCount}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-900">
                    {formatCurrency(run.grossTotalCents)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-600">
                    {formatCurrency(run.taxTotalCents)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900">
                    {formatCurrency(run.netTotalCents)}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge
                      variant={
                        run.status === "paid"
                          ? "success"
                          : run.status === "awaiting_approval"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {run.status.replace("_", " ")}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Double-Entry Journal Preview (run-2027-01)</CardTitle>
          <Badge variant={debitTotal === creditTotal ? "success" : "danger"}>
            {debitTotal === creditTotal
              ? "Balanced (DR = CR)"
              : "Out of balance"}
          </Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Account</th>
                <th className="px-5 py-3">Memo</th>
                <th className="px-5 py-3 text-right">Debit</th>
                <th className="px-5 py-3 text-right">Credit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MOCK_LEDGER_ENTRIES.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-5 py-3.5">
                    <span className="font-mono text-xs text-slate-500">
                      {entry.accountCode}
                    </span>{" "}
                    <span className="font-medium text-slate-900">
                      {entry.accountName}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {entry.memo}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-900">
                    {entry.entryType === "debit"
                      ? formatCurrency(entry.amountCents)
                      : "—"}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-900">
                    {entry.entryType === "credit"
                      ? formatCurrency(entry.amountCents)
                      : "—"}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-semibold">
                <td className="px-5 py-3" colSpan={2}>
                  Total
                </td>
                <td className="px-5 py-3 text-right font-mono">
                  {formatCurrency(debitTotal)}
                </td>
                <td className="px-5 py-3 text-right font-mono">
                  {formatCurrency(creditTotal)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
