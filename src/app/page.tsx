import Link from "next/link";
import { ArrowRight, Bot, Clock, DollarSign, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  MOCK_APPROVALS,
  MOCK_PAYROLL_RUNS,
  MOCK_WORKERS,
} from "@/server/services/mock-data";

export default function DashboardPage() {
  const agentWorkers = MOCK_WORKERS.filter((w) => w.type === "agent");
  const totalComputeSpendCents = agentWorkers.reduce(
    (sum, w) => sum + w.usageCostCents,
    0
  );
  const currentRun = MOCK_PAYROLL_RUNS[0];
  const pendingApprovals = MOCK_APPROVALS.filter((a) => a.status === "pending");

  const stats = [
    {
      label: "Active AI Agents",
      value: `${agentWorkers.length} / ${MOCK_WORKERS.length}`,
      detail: "Primary workforce",
      icon: Bot,
    },
    {
      label: "Next Payroll Run",
      value: formatCurrency(currentRun.grossTotalCents),
      detail: currentRun.periodLabel,
      icon: DollarSign,
    },
    {
      label: "Agent Compute Spend",
      value: formatCurrency(totalComputeSpendCents),
      detail: "Current billing cycle",
      icon: Clock,
    },
    {
      label: "Pending Approvals",
      value: String(pendingApprovals.length),
      detail: "Awaiting human sign-off",
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Executive Payroll Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor AI agent employees, payroll runs, compute spend, and
            required human approvals.
          </p>
        </div>
        <Link
          href="/agents"
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800"
        >
          Manage Agents
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon }) => (
          <Card key={label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <Icon className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                {value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Human Approval Queue</CardTitle>
            <Link
              href="/agents"
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {pendingApprovals.map((item) => (
              <div key={item.id} className="space-y-2 px-5 py-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">
                      {item.agentName}
                    </span>
                    <Badge
                      variant={
                        item.riskLevel === "high" ? "danger" : "warning"
                      }
                    >
                      {item.riskLevel} risk
                    </Badge>
                  </div>
                  <span className="font-mono text-sm font-semibold text-slate-900">
                    {formatCurrency(item.amountCents)}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {item.summary}
                </p>
                <p className="font-mono text-[11px] text-slate-400">
                  action: {item.action} · {formatDate(item.createdAt)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Payroll Runs</CardTitle>
            <Link
              href="/runs"
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Inspect ledger
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {MOCK_PAYROLL_RUNS.map((run) => (
              <div
                key={run.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {run.periodLabel}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {run.workerCount} workers · Prepared by{" "}
                    {run.preparedByAgent}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="font-mono text-sm font-semibold text-slate-900">
                    {formatCurrency(run.grossTotalCents)}
                  </span>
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
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
