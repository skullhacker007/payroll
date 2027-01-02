"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Loader2,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { useToast } from "@/components/ui/toast";
import { parseApiError } from "@/lib/api-toast";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import {
  EMPLOYEE_DEPARTMENT_OPTIONS,
  EMPLOYEE_ROLE_OPTIONS,
  RECRUITMENT_STAGES,
  getDepartmentForRole,
  getNextRecruitmentStage,
} from "@/lib/admin-constants";
import type {
  CandidateRecord,
  JobRequisition,
  RecruitmentStage,
} from "@/types/domain";

interface AdminRecruitmentPanelProps {
  requisitions: JobRequisition[];
  candidates: CandidateRecord[];
  busyCandidateId?: string | null;
  onAdvanceCandidate: (candidateId: string, nextStage: RecruitmentStage) => void;
  onDataChange: () => Promise<void>;
}

export function AdminRecruitmentPanel({
  requisitions,
  candidates,
  busyCandidateId = null,
  onAdvanceCandidate,
  onDataChange,
}: AdminRecruitmentPanelProps) {
  const toast = useToast();
  const [stageFilter, setStageFilter] = useState<"all" | RecruitmentStage>("all");
  const [query, setQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [showReqForm, setShowReqForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingReq, setSavingReq] = useState(false);
  const [busyReqId, setBusyReqId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  const [requisitionId, setRequisitionId] = useState<string>("");
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [experienceYears, setExperienceYears] = useState("4");
  const [expectedCtcLakhs, setExpectedCtcLakhs] = useState("18");
  const [source, setSource] = useState<
    "Referral" | "LinkedIn" | "Direct" | "Agency"
  >("Direct");

  const [reqTitle, setReqTitle] = useState("");
  const [reqDepartment, setReqDepartment] = useState("");
  const [reqLocation, setReqLocation] = useState("Bengaluru / Hybrid");
  const [reqType, setReqType] = useState<"Full-Time" | "Contract">("Full-Time");
  const [reqPriority, setReqPriority] = useState<"low" | "medium" | "high">("medium");
  const [reqOpenings, setReqOpenings] = useState("1");
  const [reqHiringManager, setReqHiringManager] = useState("");

  const roleOptions = useMemo(() => {
    const set = new Set<string>(EMPLOYEE_ROLE_OPTIONS);
    if (roleTitle.trim()) set.add(roleTitle.trim());
    return Array.from(set);
  }, [roleTitle]);

  const candidateDepartmentOptions = useMemo(() => {
    const mapped = getDepartmentForRole(roleTitle);
    if (mapped) return [mapped];
    const set = new Set<string>(EMPLOYEE_DEPARTMENT_OPTIONS);
    if (department.trim()) set.add(department.trim());
    return Array.from(set);
  }, [roleTitle, department]);

  const reqRoleOptions = useMemo(() => {
    const set = new Set<string>(EMPLOYEE_ROLE_OPTIONS);
    if (reqTitle.trim()) set.add(reqTitle.trim());
    return Array.from(set);
  }, [reqTitle]);

  const reqDepartmentOptions = useMemo(() => {
    const mapped = getDepartmentForRole(reqTitle);
    if (mapped) return [mapped];
    const set = new Set<string>(EMPLOYEE_DEPARTMENT_OPTIONS);
    if (reqDepartment.trim()) set.add(reqDepartment.trim());
    return Array.from(set);
  }, [reqTitle, reqDepartment]);

  const stageCounts = useMemo(() => {
    const counts: Record<RecruitmentStage, number> = {
      applied: 0,
      screening: 0,
      interview: 0,
      offer: 0,
      hired: 0,
    };
    for (const c of candidates) counts[c.stage] += 1;
    return counts;
  }, [candidates]);

  const filteredCandidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return candidates.filter((c) => {
      if (stageFilter !== "all" && c.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.roleTitle.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q)
      );
    });
  }, [candidates, query, stageFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCandidates.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedCandidates = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCandidates.slice(start, start + PAGE_SIZE);
  }, [filteredCandidates, safePage]);

  async function handleCreateCandidate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const exp = Number(experienceYears);
    const ctcLakhs = Number(expectedCtcLakhs);
    if (!Number.isFinite(exp) || exp < 0 || !Number.isFinite(ctcLakhs) || ctcLakhs < 0) {
      toast.error("Invalid input", "Enter valid experience and CTC values.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requisitionId: requisitionId || null,
          name: name.trim(),
          roleTitle: roleTitle.trim(),
          department: department.trim(),
          experienceYears: Math.round(exp),
          expectedCtcAnnualCents: Math.round(ctcLakhs * 100_000 * 100),
          stage: "applied",
          source,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Could not add candidate",
          parseApiError(data, "Please check candidate details and try again.")
        );
        return;
      }

      setRequisitionId("");
      setName("");
      setRoleTitle("");
      setExperienceYears("4");
      setExpectedCtcLakhs("18");
      setShowAddForm(false);
      await onDataChange();
      toast.success("Candidate added", "Saved to PostgreSQL.");
    } catch {
      toast.error("Connection error", "Unable to reach candidates API.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateRequisition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const openings = Number(reqOpenings);
    if (!Number.isFinite(openings) || openings < 1) {
      toast.error("Invalid openings", "Enter at least 1 opening.");
      return;
    }

    setSavingReq(true);
    try {
      const response = await fetch("/api/admin/requisitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: reqTitle.trim(),
          department: reqDepartment.trim(),
          location: reqLocation.trim(),
          employmentType: reqType,
          priority: reqPriority,
          openings: Math.round(openings),
          hiringManager: reqHiringManager.trim(),
          status: "open",
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Could not create requisition",
          parseApiError(data, "Please check role details and try again.")
        );
        return;
      }
      setReqTitle("");
      setReqHiringManager("");
      setReqOpenings("1");
      setShowReqForm(false);
      await onDataChange();
      toast.success("Requisition opened", "Saved to PostgreSQL.");
    } catch {
      toast.error("Connection error", "Unable to reach requisitions API.");
    } finally {
      setSavingReq(false);
    }
  }

  async function handleToggleRequisitionStatus(req: JobRequisition) {
    const nextStatus = req.status === "filled" ? "open" : "filled";
    setBusyReqId(req.id);
    try {
      const response = await fetch(`/api/admin/requisitions/${req.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Update failed",
          parseApiError(data, "Unable to update requisition status.")
        );
        return;
      }
      await onDataChange();
      toast.success(
        nextStatus === "filled" ? "Role marked filled" : "Role reopened",
        req.title
      );
    } catch {
      toast.error("Connection error", "Unable to reach requisitions API.");
    } finally {
      setBusyReqId(null);
    }
  }

  async function handleDeleteCandidate(id: string, candidateName: string) {
    setDeletingId(id);
    try {
      const response = await fetch(`/api/admin/candidates/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Delete failed",
          parseApiError(data, "Unable to delete candidate.")
        );
        return;
      }
      await onDataChange();
      toast.success("Candidate removed", `${candidateName} deleted from DB.`);
    } catch {
      toast.error("Connection error", "Unable to reach candidates API.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-[#0A2540]">
            Recruitment &amp; Talent Pipeline
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Track open requisitions, monitor interview velocity, and advance
            candidates through hiring stages.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowReqForm((v) => !v);
              setShowAddForm(false);
            }}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 text-sm font-medium text-[#0A2540] transition-colors hover:bg-slate-200 sm:min-h-10"
          >
            {showReqForm ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                Close Role Form
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Open Role
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAddForm((v) => !v);
              setShowReqForm(false);
            }}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0B5FFF] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0042C7] sm:min-h-10"
          >
            {showAddForm ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                Close Form
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Candidate
              </>
            )}
          </button>
        </div>
      </div>

      {showReqForm && (
        <Card className="rounded-2xl border-slate-200 bg-slate-50/70">
          <CardHeader>
            <CardTitle>Open New Job Requisition</CardTitle>
            <Badge variant="info">Persisted to DB</Badge>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreateRequisition}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="space-y-1">
                <label htmlFor="req-title" className="text-xs font-medium text-slate-700">
                  Role Title
                </label>
                <select
                  id="req-title"
                  required
                  value={reqTitle}
                  onChange={(e) => {
                    const nextRole = e.target.value;
                    setReqTitle(nextRole);
                    setReqDepartment(getDepartmentForRole(nextRole) ?? "");
                  }}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="">Select role</option>
                  {reqRoleOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="req-dept" className="text-xs font-medium text-slate-700">
                  Department
                </label>
                <select
                  id="req-dept"
                  required
                  value={reqDepartment}
                  onChange={(e) => setReqDepartment(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="">Select department</option>
                  {reqDepartmentOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="req-loc" className="text-xs font-medium text-slate-700">
                  Location
                </label>
                <input
                  id="req-loc"
                  required
                  value={reqLocation}
                  onChange={(e) => setReqLocation(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="req-mgr" className="text-xs font-medium text-slate-700">
                  Hiring Manager
                </label>
                <input
                  id="req-mgr"
                  required
                  value={reqHiringManager}
                  onChange={(e) => setReqHiringManager(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="req-type" className="text-xs font-medium text-slate-700">
                  Employment Type
                </label>
                <select
                  id="req-type"
                  value={reqType}
                  onChange={(e) => setReqType(e.target.value as "Full-Time" | "Contract")}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="req-open" className="text-xs font-medium text-slate-700">
                    Openings
                  </label>
                  <input
                    id="req-open"
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={reqOpenings}
                    onChange={(e) => setReqOpenings(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="req-prio" className="text-xs font-medium text-slate-700">
                    Priority
                  </label>
                  <select
                    id="req-prio"
                    value={reqPriority}
                    onChange={(e) =>
                      setReqPriority(e.target.value as "low" | "medium" | "high")
                    }
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end sm:col-span-2 lg:col-span-3">
                <button
                  type="submit"
                  disabled={savingReq}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#0A2540] px-5 text-sm font-medium text-white hover:bg-[#133557] disabled:opacity-60 sm:min-h-10"
                >
                  {savingReq ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving...
                    </span>
                  ) : (
                    "Save Requisition"
                  )}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showAddForm && (
        <Card className="rounded-2xl border-blue-200/80 bg-blue-50/30">
          <CardHeader>
            <CardTitle>Add Candidate to Pipeline</CardTitle>
            <Badge variant="info">Persisted to DB</Badge>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleCreateCandidate}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                <label htmlFor="can-req" className="text-xs font-medium text-slate-700">
                  Link to Open Requisition (optional)
                </label>
                <select
                  id="can-req"
                  value={requisitionId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setRequisitionId(nextId);
                    const matched = requisitions.find((r) => r.id === nextId);
                    if (matched) {
                      setRoleTitle(matched.title);
                      setDepartment(matched.department);
                    }
                  }}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="">Not linked</option>
                  {requisitions
                    .filter((r) => r.status !== "filled")
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.department})
                      </option>
                    ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="can-name" className="text-xs font-medium text-slate-700">
                  Candidate Name
                </label>
                <input
                  id="can-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="can-role" className="text-xs font-medium text-slate-700">
                  Role Title
                </label>
                <select
                  id="can-role"
                  required
                  value={roleTitle}
                  onChange={(e) => {
                    const nextRole = e.target.value;
                    setRoleTitle(nextRole);
                    setDepartment(getDepartmentForRole(nextRole) ?? "");
                  }}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="">Select role</option>
                  {roleOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="can-dept" className="text-xs font-medium text-slate-700">
                  Department
                </label>
                <select
                  id="can-dept"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="">Select department</option>
                  {candidateDepartmentOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="can-exp" className="text-xs font-medium text-slate-700">
                  Experience (Years)
                </label>
                <input
                  id="can-exp"
                  type="number"
                  min={0}
                  max={50}
                  required
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="can-ctc" className="text-xs font-medium text-slate-700">
                  Expected CTC (Lakhs/yr)
                </label>
                <input
                  id="can-ctc"
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={expectedCtcLakhs}
                  onChange={(e) => setExpectedCtcLakhs(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="can-src" className="text-xs font-medium text-slate-700">
                  Source
                </label>
                <select
                  id="can-src"
                  value={source}
                  onChange={(e) =>
                    setSource(
                      e.target.value as
                        | "Referral"
                        | "LinkedIn"
                        | "Direct"
                        | "Agency"
                    )
                  }
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="Direct">Direct</option>
                  <option value="Referral">Referral</option>
                  <option value="LinkedIn">LinkedIn</option>
                  <option value="Agency">Agency</option>
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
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
                  ) : (
                    "Save Candidate"
                  )}
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Stage Funnel */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {RECRUITMENT_STAGES.map((stage) => {
          const active = stageFilter === stage;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => {
                setStageFilter(active ? "all" : stage);
                setPage(1);
              }}
              className={`rounded-2xl border p-4 text-left transition-all ${
                active
                  ? "border-[#0B5FFF] bg-blue-50/70"
                  : "border-slate-200/90 bg-white hover:border-slate-300"
              }`}
            >
              <p className="text-xs font-medium text-slate-500">
                {formatStatusLabel(stage)}
              </p>
              <p className="mt-1.5 text-2xl font-semibold text-[#0A2540] tabular-nums">
                {stageCounts[stage]}
              </p>
            </button>
          );
        })}
      </section>

      {/* Requisitions */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[#0A2540]">
          Open Requisitions
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {requisitions.map((req) => (
            <Card key={req.id} className="rounded-2xl border-slate-200/90">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="truncate text-sm font-semibold text-[#0A2540]">
                      {req.title}
                    </h4>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{req.location}</span>
                    </p>
                  </div>
                  <Badge
                    variant={
                      req.priority === "high"
                        ? "danger"
                        : req.priority === "medium"
                          ? "warning"
                          : "neutral"
                    }
                    className="shrink-0"
                  >
                    {formatStatusLabel(req.priority)}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="info">{req.department}</Badge>
                  <Badge variant="neutral">{req.type}</Badge>
                  {req.status === "filled" && (
                    <Badge variant="success">Filled</Badge>
                  )}
                  <span className="ml-auto font-medium text-slate-600 tabular-nums">
                    {req.applicants} applicants · {req.openings}{" "}
                    {req.openings === 1 ? "seat" : "seats"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                  <span className="truncate text-slate-500">
                    HM: {req.hiringManager}
                  </span>
                  <button
                    type="button"
                    disabled={busyReqId === req.id}
                    onClick={() => handleToggleRequisitionStatus(req)}
                    className="inline-flex shrink-0 items-center gap-1 font-medium text-[#0B5FFF] hover:underline disabled:opacity-50"
                  >
                    {busyReqId === req.id && (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    )}
                    {req.status === "filled" ? "Reopen" : "Mark Filled"}
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Candidate Pipeline */}
      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <CardTitle>Candidate Pipeline</CardTitle>
            <Badge variant="neutral">{filteredCandidates.length}</Badge>
          </div>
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
              placeholder="Search candidates..."
              aria-label="Search candidates"
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-base text-[#0A2540] placeholder:text-slate-400 focus:border-[#0B5FFF] focus:bg-white focus:outline-none sm:min-h-9 sm:w-56 sm:rounded-lg sm:text-sm"
            />
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Candidate</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Source</th>
                <th className="px-5 py-3 text-right">Expected CTC</th>
                <th className="px-5 py-3">Stage</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedCandidates.map((candidate) => {
                const nextStage = getNextRecruitmentStage(candidate.stage);
                const isAdvancing = busyCandidateId === candidate.id;
                const isDeleting = deletingId === candidate.id;
                return (
                  <tr key={candidate.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0A2540]">
                        {candidate.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {candidate.experienceYears} yrs ·{" "}
                        {formatDate(candidate.appliedAt)}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-slate-700">{candidate.roleTitle}</p>
                      <p className="text-xs text-slate-500">
                        {candidate.department}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {candidate.source}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-[#0A2540] tabular-nums">
                      {formatCurrency(candidate.expectedCtcAnnualCents)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          candidate.stage === "hired"
                            ? "success"
                            : candidate.stage === "offer"
                              ? "info"
                              : candidate.stage === "interview"
                                ? "warning"
                                : "neutral"
                        }
                      >
                        {formatStatusLabel(candidate.stage)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {nextStage ? (
                          <button
                            type="button"
                            disabled={isAdvancing}
                            onClick={() =>
                              onAdvanceCandidate(candidate.id, nextStage)
                            }
                            className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-slate-100 px-3 text-xs font-medium text-[#0A2540] transition-colors hover:bg-[#0B5FFF] hover:text-white disabled:opacity-60"
                          >
                            {isAdvancing ? (
                              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                            ) : (
                              <>
                                <span>{formatStatusLabel(nextStage)}</span>
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="px-2 text-xs font-medium text-emerald-700">
                            Completed
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() =>
                            handleDeleteCandidate(candidate.id, candidate.name)
                          }
                          aria-label={`Delete ${candidate.name}`}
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
              })}
            </tbody>
          </table>
        </div>
        <TablePagination
          totalItems={filteredCandidates.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </Card>
    </div>
  );
}
