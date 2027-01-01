import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { MOCK_AUDIT_LOGS } from "@/server/services/mock-data";

export default function AuditPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Immutable Audit Trail
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Every autonomous agent check, approval request, and human payout
          decision is logged for compliance.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Events</CardTitle>
          <Badge variant="neutral">{MOCK_AUDIT_LOGS.length} events</Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Resource</th>
                <th className="px-5 py-3">Outcome</th>
                <th className="px-5 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MOCK_AUDIT_LOGS.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">
                      {event.actorName}
                    </p>
                    <p className="text-xs text-slate-500">{event.actorType}</p>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-800">
                    {event.action}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                    {event.resource}
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge
                      variant={
                        event.outcome === "success"
                          ? "success"
                          : event.outcome === "flagged"
                            ? "warning"
                            : "danger"
                      }
                    >
                      {event.outcome}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {formatDate(event.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
