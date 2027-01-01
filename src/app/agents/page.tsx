import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { AGENT_BLUEPRINTS } from "@/server/agents/registry";
import { MOCK_WORKERS } from "@/server/services/mock-data";

export default function AgentsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Agent Workforce
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          AI employees registered across payroll operations, compliance, risk
          monitoring, and onboarding.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Workforce Roster</CardTitle>
          <Badge variant="neutral">{MOCK_WORKERS.length} total</Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Worker</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Autonomy</th>
                <th className="px-5 py-3 text-right">Budget / Base</th>
                <th className="px-5 py-3 text-right">Usage Spend</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MOCK_WORKERS.map((worker) => (
                <tr key={worker.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">{worker.name}</p>
                    <p className="text-xs text-slate-500">{worker.role}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge
                      variant={worker.type === "agent" ? "info" : "neutral"}
                    >
                      {worker.type}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {worker.department}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                    {worker.autonomyLevel}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-900">
                    {formatCurrency(worker.compensationCents)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-600">
                    {formatCurrency(worker.usageCostCents)}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge
                      variant={
                        worker.status === "active"
                          ? "success"
                          : worker.status === "needs_review"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {worker.status.replace("_", " ")}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <section className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Guardrails &amp; Approval Policies
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {AGENT_BLUEPRINTS.map((agent) => (
            <Card key={agent.id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {agent.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {agent.role} · {agent.model}
                    </p>
                  </div>
                  <Badge variant="info">{agent.department}</Badge>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {agent.description}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {agent.requiresHumanApprovalFor.map((action) => (
                    <span
                      key={action}
                      className="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[11px] text-amber-800 ring-1 ring-inset ring-amber-200"
                    >
                      gate: {action}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
