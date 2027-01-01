"use client";

import { useMemo, useState } from "react";
import { Lock, Search, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { formatDate, formatStatusLabel } from "@/lib/utils";
import type { AuditLogView } from "@/types/domain";

interface AdminAuditPanelProps {
  auditLogs: AuditLogView[];
}

export function AdminAuditPanel({ auditLogs }: AdminAuditPanelProps) {
  const [query, setQuery] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState<
    "all" | "success" | "flagged" | "blocked"
  >("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((event) => {
      if (outcomeFilter !== "all" && event.outcome !== outcomeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        event.actorName.toLowerCase().includes(q) ||
        event.action.toLowerCase().includes(q) ||
        event.resource.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, outcomeFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedLogs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, safePage]);

  const controls = [
    {
      title: "Human Approval Gate",
      description:
        "All NEFT/IMPS disbursements and tax filings require explicit admin sign-off.",
      status: "Enforced",
    },
    {
      title: "Session & CSRF Protection",
      description:
        "HttpOnly SameSite cookies, origin verification, and per-route rate limiting.",
      status: "Active",
    },
    {
      title: "Double-Entry Invariant",
      description:
        "Every payroll run validates total debits equal credits before approval.",
      status: "Verified",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[#0A2540]">
          Admin Controls &amp; Audit Trail
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Security posture, approval guardrails, and immutable activity logs
          across payroll, HR, recruitment, and client operations.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        {controls.map((control) => (
          <Card key={control.title} className="rounded-2xl border-slate-200/90">
            <CardContent className="space-y-2 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  {control.title.includes("Session") ? (
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <Badge variant="success">{control.status}</Badge>
              </div>
              <h3 className="text-sm font-semibold text-[#0A2540]">
                {control.title}
              </h3>
              <p className="text-pretty text-xs leading-relaxed text-slate-500">
                {control.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <CardTitle>Immutable Event Log</CardTitle>
            <Badge variant="neutral">{filteredLogs.length}</Badge>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search actor or action..."
                aria-label="Search audit log"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:w-52 sm:rounded-lg sm:text-sm"
              />
            </div>
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              {(["all", "success", "flagged", "blocked"] as const).map(
                (outcome) => (
                  <button
                    key={outcome}
                    type="button"
                    onClick={() => {
                      setOutcomeFilter(outcome);
                      setPage(1);
                    }}
                    className={`min-h-9 rounded-lg px-2.5 text-xs font-medium capitalize transition-colors sm:min-h-7 ${
                      outcomeFilter === outcome
                        ? "bg-white text-[#0A2540] shadow-xs"
                        : "text-slate-600 hover:text-[#0A2540]"
                    }`}
                  >
                    {outcome}
                  </button>
                )
              )}
            </div>
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Resource</th>
                <th className="px-5 py-3">Outcome</th>
                <th className="px-5 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No audit events match your filter.
                  </td>
                </tr>
              ) : (
                pagedLogs.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0A2540]">
                        {event.actorName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatStatusLabel(event.actorType)}
                      </p>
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
                        {formatStatusLabel(event.outcome)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatDate(event.timestamp)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          totalItems={filteredLogs.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
