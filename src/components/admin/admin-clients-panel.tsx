"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Building2,
  IndianRupee,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { useToast } from "@/components/ui/toast";
import { parseApiError } from "@/lib/api-toast";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import type { ClientAccount } from "@/types/domain";

interface AdminClientsPanelProps {
  clients: ClientAccount[];
  onDataChange: () => Promise<void>;
}

type ClientStatus = ClientAccount["status"];
type ClientSla = ClientAccount["slaHealth"];

export function AdminClientsPanel({
  clients,
  onDataChange,
}: AdminClientsPanelProps) {
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ClientStatus>("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 7;

  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("Technology");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [employeeCount, setEmployeeCount] = useState("25");
  const [retainerInr, setRetainerInr] = useState("50000");
  const [slaHealth, setSlaHealth] = useState<ClientSla>("healthy");
  const [status, setStatus] = useState<ClientStatus>("onboarding");

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setIndustry("Technology");
    setContactName("");
    setContactEmail("");
    setContactPhone("");
    setEmployeeCount("25");
    setRetainerInr("50000");
    setSlaHealth("healthy");
    setStatus("onboarding");
    setShowForm(false);
  };

  const openEditForm = (client: ClientAccount) => {
    setEditingId(client.id);
    setName(client.name);
    setIndustry(client.industry);
    setContactName(client.contactName);
    setContactEmail(client.contactEmail);
    setContactPhone(client.contactPhone ?? "");
    setEmployeeCount(String(client.employeeCount));
    setRetainerInr(String(Math.round(client.monthlyRetainerCents / 100)));
    setSlaHealth(client.slaHealth);
    setStatus(client.status);
    setShowForm(true);
  };

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((client) => {
      if (statusFilter !== "all" && client.status !== statusFilter) return false;
      if (!q) return true;
      return (
        client.name.toLowerCase().includes(q) ||
        client.industry.toLowerCase().includes(q) ||
        client.contactName.toLowerCase().includes(q) ||
        client.contactEmail.toLowerCase().includes(q)
      );
    });
  }, [clients, query, statusFilter]);

  const activeOrOnboarding = clients.filter(
    (c) => c.status !== "paused" && c.status !== "deactive"
  );
  const totalRetainerCents = activeOrOnboarding.reduce(
    (sum, c) => sum + c.monthlyRetainerCents,
    0
  );
  const totalSeats = activeOrOnboarding.reduce(
    (sum, c) => sum + c.employeeCount,
    0
  );
  const totalAssigned = activeOrOnboarding.reduce(
    (sum, c) => sum + (c.assignedEmployeesCount ?? 0),
    0
  );

  const totalPages = Math.max(1, Math.ceil(filteredClients.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedClients = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredClients.slice(start, start + PAGE_SIZE);
  }, [filteredClients, safePage]);

  async function handleSubmitClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const seats = Number(employeeCount);
    const retainer = Number(retainerInr);
    if (!Number.isFinite(seats) || seats < 1 || !Number.isFinite(retainer) || retainer < 0) {
      toast.error("Invalid values", "Enter valid seat count and retainer amount.");
      return;
    }

    const basePayload = {
      name: name.trim(),
      industry: industry.trim(),
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim() || null,
      employeeCount: Math.round(seats),
      monthlyRetainerCents: Math.round(retainer * 100),
      slaHealth,
      status,
    };

    setSaving(true);
    try {
      const response = await fetch(
        editingId ? `/api/admin/clients/${editingId}` : "/api/admin/clients",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            editingId
              ? basePayload
              : {
                  ...basePayload,
                  nextCycleDate: new Date(
                    Date.now() + 30 * 24 * 60 * 60 * 1000
                  ).toISOString(),
                }
          ),
        }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          editingId ? "Could not update client" : "Could not add client",
          parseApiError(data, "Please check client details and try again.")
        );
        return;
      }

      const isEdit = Boolean(editingId);
      resetForm();
      await onDataChange();
      toast.success(
        isEdit ? "Client updated" : "Client added",
        "Saved to PostgreSQL."
      );
    } catch {
      toast.error("Connection error", "Unable to reach clients API.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteClient(id: string, clientName: string) {
    setDeletingId(id);
    try {
      const response = await fetch(`/api/admin/clients/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Delete failed",
          parseApiError(data, "Unable to delete client.")
        );
        return;
      }
      if (editingId === id) resetForm();
      await onDataChange();
      toast.success("Client removed", `${clientName} deleted from database.`);
    } catch {
      toast.error("Connection error", "Unable to reach clients API.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#0A2540]">
            Client Portfolio &amp; Managed Payroll
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Track assigned staff vs contracted seats, retainers, next cycles,
            and SLA health.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setEditingId(null);
              setShowForm(true);
            }
          }}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B5FFF] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0042C7] sm:min-h-10"
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              Close Form
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Client
            </>
          )}
        </button>
      </div>

      {showForm && (
        <Card className="rounded-2xl border-blue-200/80 bg-blue-50/30">
          <CardHeader>
            <CardTitle>
              {editingId ? "Edit Client Account" : "Add Client Account"}
            </CardTitle>
            <Badge variant="info">Persisted to DB</Badge>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmitClient}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="space-y-1">
                <label htmlFor="cli-name" className="text-xs font-medium text-slate-700">
                  Company Name
                </label>
                <input
                  id="cli-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cli-ind" className="text-xs font-medium text-slate-700">
                  Industry
                </label>
                <input
                  id="cli-ind"
                  required
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cli-contact" className="text-xs font-medium text-slate-700">
                  Primary Contact
                </label>
                <input
                  id="cli-contact"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cli-email" className="text-xs font-medium text-slate-700">
                  Contact Email
                </label>
                <input
                  id="cli-email"
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cli-phone" className="text-xs font-medium text-slate-700">
                  Contact Phone
                </label>
                <input
                  id="cli-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cli-seats" className="text-xs font-medium text-slate-700">
                  Contracted Seats
                </label>
                <input
                  id="cli-seats"
                  type="number"
                  min={1}
                  required
                  value={employeeCount}
                  onChange={(e) => setEmployeeCount(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cli-retainer" className="text-xs font-medium text-slate-700">
                  Monthly Retainer (INR)
                </label>
                <input
                  id="cli-retainer"
                  type="number"
                  min={0}
                  step="500"
                  required
                  value={retainerInr}
                  onChange={(e) => setRetainerInr(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cli-sla" className="text-xs font-medium text-slate-700">
                  SLA Health
                </label>
                <select
                  id="cli-sla"
                  value={slaHealth}
                  onChange={(e) => setSlaHealth(e.target.value as ClientSla)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="healthy">Healthy</option>
                  <option value="watch">Watch</option>
                  <option value="at_risk">At Risk</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="cli-status" className="text-xs font-medium text-slate-700">
                  Account Status
                </label>
                <select
                  id="cli-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ClientStatus)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="active">Active</option>
                  <option value="onboarding">Onboarding</option>
                  <option value="paused">Paused</option>
                  <option value="deactive">Deactive</option>
                </select>
              </div>
              <div className="flex justify-end sm:col-span-2 lg:col-span-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0A2540] px-5 text-sm font-medium text-white hover:bg-[#133557] disabled:opacity-60 sm:min-h-10"
                >
                  {saving ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving...
                    </span>
                  ) : editingId ? (
                    "Save Changes"
                  ) : (
                    "Save Client"
                  )}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="flex items-center gap-3.5 p-5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0B5FFF]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Active Accounts
              </p>
              <p className="text-2xl font-semibold text-[#0A2540] tabular-nums">
                {clients.filter((c) => c.status === "active").length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="flex items-center gap-3.5 p-5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <IndianRupee className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Monthly Retainer
              </p>
              <p className="truncate text-xl font-semibold text-[#0A2540] tabular-nums xl:text-2xl">
                {formatCurrency(totalRetainerCents)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200/90">
          <CardContent className="flex items-center gap-3.5 p-5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Assigned / Seats
              </p>
              <p className="text-2xl font-semibold text-[#0A2540] tabular-nums">
                {totalAssigned} / {totalSeats}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <CardTitle>Client Accounts</CardTitle>
            <Badge variant="neutral">{filteredClients.length}</Badge>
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
                placeholder="Search clients..."
                aria-label="Search client accounts"
                className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:w-52 sm:rounded-lg sm:text-sm"
              />
            </div>
            <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
              {(["all", "active", "onboarding", "paused", "deactive"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setStatusFilter(st);
                      setPage(1);
                    }}
                    className={`min-h-9 shrink-0 rounded-lg px-3 text-xs font-medium capitalize transition-colors sm:min-h-7 ${
                      statusFilter === st
                        ? "bg-white text-[#0A2540] shadow-xs"
                        : "text-slate-600 hover:text-[#0A2540]"
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Client</th>
                <th className="px-5 py-3">Primary Contact</th>
                <th className="px-5 py-3 text-right">Staff / Seats</th>
                <th className="px-5 py-3 text-right">Monthly Retainer</th>
                <th className="px-5 py-3">Next Cycle</th>
                <th className="px-5 py-3">SLA</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClients.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No client accounts match your filter.
                  </td>
                </tr>
              ) : (
                pagedClients.map((client) => {
                  const isDeleting = deletingId === client.id;
                  return (
                    <tr key={client.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#0A2540]">
                          {client.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {client.industry}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-700">{client.contactName}</p>
                        <p className="text-xs text-slate-500">
                          {client.contactEmail}
                        </p>
                        {client.contactPhone && (
                          <p className="text-xs text-slate-500">
                            {client.contactPhone}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                        {client.assignedEmployeesCount ?? 0} /{" "}
                        {client.employeeCount}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#0A2540] tabular-nums">
                        {formatCurrency(client.monthlyRetainerCents)}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {formatDate(client.nextCycleDate)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            client.slaHealth === "healthy"
                              ? "success"
                              : client.slaHealth === "watch"
                                ? "warning"
                                : "danger"
                          }
                        >
                          {formatStatusLabel(client.slaHealth)}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={
                            client.status === "active"
                              ? "info"
                              : client.status === "onboarding"
                                ? "warning"
                                : client.status === "deactive"
                                  ? "danger"
                                  : "neutral"
                          }
                        >
                          {formatStatusLabel(client.status)}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditForm(client)}
                            aria-label={`Edit ${client.name}`}
                            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-blue-50 hover:text-[#0B5FFF]"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() =>
                              handleDeleteClient(client.id, client.name)
                            }
                            aria-label={`Delete ${client.name}`}
                            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          totalItems={filteredClients.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
