"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { HR_NAV_ITEMS } from "@/components/layout/hr-nav";
import { parseApiError } from "@/lib/api-toast";
import type {
  HrPermissionAction,
  HrPermissionGrant,
  HrPermissionModule,
  HrPermissionsMap,
} from "@/server/auth/hr-permissions";
import type { HrTabId } from "@/types/domain";

const MODULES: { id: HrPermissionModule; label: string; hint: string }[] = [
  { id: "employees", label: "Employees", hint: "Staff records & contact info" },
  { id: "assets", label: "Assets", hint: "Laptops, movable & repairs" },
  { id: "leaves", label: "Leaves", hint: "Leave requests & approvals" },
];

const ACTIONS: { id: HrPermissionAction; label: string }[] = [
  { id: "read", label: "Read" },
  { id: "write", label: "Write" },
  { id: "edit", label: "Edit" },
  { id: "delete", label: "Delete" },
];

function readOnlyPermissions(): HrPermissionsMap {
  return {
    employees: { read: true, write: false, edit: false, delete: false },
    assets: { read: true, write: false, edit: false, delete: false },
    leaves: { read: true, write: false, edit: false, delete: false },
  };
}

function allSidebarTabs(): HrTabId[] {
  return HR_NAV_ITEMS.map((item) => item.id);
}

interface HrDirectoryUser {
  id: string;
  name: string;
  email: string;
  permissions: HrPermissionsMap;
  sidebarTabs: HrTabId[];
}

export function AdminHrAccessPanel() {
  const toast = useToast();
  const [grants, setGrants] = useState<HrPermissionGrant[]>([]);
  const [hrUsers, setHrUsers] = useState<HrDirectoryUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [revokingEmail, setRevokingEmail] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [draft, setDraft] = useState<HrPermissionsMap>(readOnlyPermissions);
  const [sidebarTabs, setSidebarTabs] = useState<HrTabId[]>(allSidebarTabs);

  const loadGrants = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/hr-permissions", {
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Unable to load HR permissions",
          parseApiError(data, "Please try again.")
        );
        return;
      }
      setGrants((data?.grants ?? []) as HrPermissionGrant[]);
      setHrUsers((data?.hrUsers ?? []) as HrDirectoryUser[]);
    } catch {
      toast.error("Network error", "Unable to reach the server.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/hr-permissions", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!active) return;
        if (!response.ok) {
          toast.error(
            "Unable to load HR permissions",
            parseApiError(data, "Please try again.")
          );
          return;
        }
        setGrants((data?.grants ?? []) as HrPermissionGrant[]);
        setHrUsers((data?.hrUsers ?? []) as HrDirectoryUser[]);
      })
      .catch(() => {
        if (active) {
          toast.error("Network error", "Unable to reach the server.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  function togglePermission(
    mod: HrPermissionModule,
    action: HrPermissionAction
  ) {
    setDraft((prev) => {
      const current = prev[mod];
      const nextVal = !current[action];
      if (action === "read" && !nextVal) {
        return {
          ...prev,
          [mod]: { read: false, write: false, edit: false, delete: false },
        };
      }
      return {
        ...prev,
        [mod]: {
          ...current,
          [action]: nextVal,
          read: action !== "read" && nextVal ? true : action === "read" ? nextVal : current.read,
        },
      };
    });
  }

  function toggleSidebarTab(tab: HrTabId) {
    if (tab === "overview") return;
    setSidebarTabs((prev) =>
      prev.includes(tab) ? prev.filter((t) => t !== tab) : [...prev, tab]
    );
  }

  function loadGrantIntoForm(grant: HrPermissionGrant) {
    setEmail(grant.email);
    setDraft(structuredClone(grant.permissions));
    setSidebarTabs(
      grant.sidebarTabs?.length ? [...grant.sidebarTabs] : allSidebarTabs()
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      toast.error("Email required", "Enter the HR user's email address.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/admin/hr-permissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          permissions: draft,
          sidebarTabs,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Save failed",
          parseApiError(data, "Unable to update HR permissions.")
        );
        return;
      }
      toast.success("Permissions updated", `Saved access for ${trimmed}.`);
      setEmail("");
      setDraft(readOnlyPermissions());
      setSidebarTabs(allSidebarTabs());
      await loadGrants();
    } catch {
      toast.error("Network error", "Unable to save permissions.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRevoke(targetEmail: string) {
    setRevokingEmail(targetEmail);
    try {
      const response = await fetch(
        `/api/admin/hr-permissions?email=${encodeURIComponent(targetEmail)}`,
        { method: "DELETE" }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Revoke failed",
          parseApiError(data, "Unable to reset permissions.")
        );
        return;
      }
      toast.success("Access reset", `${targetEmail} is now read-only.`);
      await loadGrants();
    } catch {
      toast.error("Network error", "Unable to revoke permissions.");
    } finally {
      setRevokingEmail(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Default policy notice */}
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-blue-50/70 p-4">
        <div className="flex min-w-0 items-start gap-3">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-[#0B5FFF]"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0A2540]">
              Default HR access is Read-Only
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Every HR email can only view records unless you explicitly grant
              Write (add), Edit (update), or Delete access below.
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#0B5FFF]">
          Enforced on API
        </span>
      </div>

      {/* HR directory list */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#0A2540]">
            HR Accounts
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
            {hrUsers.length}
          </span>
        </div>

        {loading ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading HR accounts...
          </div>
        ) : hrUsers.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">
            No HR accounts found. Enter an HR email below to pre-assign
            permissions.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {hrUsers.map((hr) => {
              const hasCustom = grants.some((g) => g.email === hr.email);
              return (
                <div
                  key={hr.id}
                  className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-[#0A2540]">
                        {hr.name}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          hasCustom
                            ? "bg-blue-50 text-[#0B5FFF]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {hasCustom ? "Custom Access" : "Read-Only"}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {hr.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(hr.email);
                      setDraft(structuredClone(hr.permissions));
                      setSidebarTabs(
                        hr.sidebarTabs?.length
                          ? [...hr.sidebarTabs]
                          : allSidebarTabs()
                      );
                    }}
                    className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 px-3.5 text-xs font-semibold text-[#0A2540] transition-colors hover:bg-slate-200"
                  >
                    Manage Access
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Grant / update form */}
      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="hr-perm-email"
              className="block text-xs font-semibold text-[#0A2540]"
            >
              HR Email Address
            </label>
            <input
              id="hr-perm-email"
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hr@company.com"
              className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:outline-none focus:ring-2 focus:ring-[#0B5FFF]/20 sm:text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B5FFF] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0042C7] disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Save Permissions
              </>
            )}
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Module</th>
                {ACTIONS.map((action) => (
                  <th key={action.id} className="px-3 py-3 text-center">
                    {action.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {MODULES.map((mod) => (
                <tr key={mod.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#0A2540]">{mod.label}</p>
                    <p className="text-[11px] text-slate-500">{mod.hint}</p>
                  </td>
                  {ACTIONS.map((action) => {
                    const checked = draft[mod.id][action.id];
                    return (
                      <td key={action.id} className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePermission(mod.id, action.id)}
                          aria-label={`${mod.label} ${action.label}`}
                          className="h-4 w-4 cursor-pointer rounded accent-[#0B5FFF]"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-[#0A2540]">
            HR Sidebar Options
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {HR_NAV_ITEMS.map((item) => {
              const checked = sidebarTabs.includes(item.id);
              const locked = item.id === "overview";
              return (
                <label
                  key={item.id}
                  className={`flex min-h-10 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                    checked
                      ? "bg-blue-50 text-[#0A2540]"
                      : "bg-slate-50 text-slate-500"
                  } ${locked ? "opacity-80" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={locked}
                    onChange={() => toggleSidebarTab(item.id)}
                    className="h-4 w-4 rounded accent-[#0B5FFF]"
                  />
                  <span className="truncate">{item.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      </form>

      {/* Active grants list */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-[#0A2540]">
          Assigned HR Permissions
        </h2>

        {loading ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading permissions...
          </div>
        ) : grants.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">
            No custom HR grants yet. All HR users currently have Read-Only
            access.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {grants.map((grant) => (
              <div
                key={grant.email}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <p className="truncate text-sm font-semibold text-[#0A2540]">
                    {grant.email}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {MODULES.map((mod) => {
                      const set = grant.permissions[mod.id];
                      const active = ACTIONS.filter((a) => set[a.id]).map(
                        (a) => a.label
                      );
                      return (
                        <span
                          key={mod.id}
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {mod.label}:{" "}
                          {active.length > 0 ? active.join(", ") : "None"}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadGrantIntoForm(grant)}
                    className="inline-flex min-h-10 items-center rounded-lg bg-slate-100 px-3 text-xs font-semibold text-[#0A2540] transition-colors hover:bg-slate-200"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={revokingEmail === grant.email}
                    onClick={() => void handleRevoke(grant.email)}
                    className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-rose-50 px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
