"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Armchair, Boxes, Building, Laptop, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { useToast } from "@/components/ui/toast";
import { inferPaidCategory } from "@/lib/admin-constants";
import { parseApiError } from "@/lib/api-toast";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import type {
  AssetClass,
  AssetRecord,
  AssetStatus,
  FinanceEntryRecord,
  OwnerFinancialSummary,
} from "@/types/domain";
import { AdminFinanceLedger } from "./admin-finance-panel";

interface AdminAssetsPanelProps {
  ownerSummary: OwnerFinancialSummary;
  assets: AssetRecord[];
  financeEntries: FinanceEntryRecord[];
  onDataChange: () => Promise<void>;
}

export function AdminAssetsPanel({
  ownerSummary: s,
  assets,
  financeEntries,
  onDataChange,
}: AdminAssetsPanelProps) {
  const toast = useToast();
  const [classFilter, setClassFilter] = useState<"all" | AssetClass>("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 7;
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [assetClass, setAssetClass] = useState<AssetClass>("computer");
  const [category, setCategory] = useState("Laptop");
  const [serialOrTag, setSerialOrTag] = useState("");
  const [location, setLocation] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [purchaseValueInr, setPurchaseValueInr] = useState("");
  const [currentValueInr, setCurrentValueInr] = useState("");
  const [status, setStatus] = useState<AssetStatus>("active");

  const filteredAssets = useMemo(
    () =>
      classFilter === "all"
        ? assets
        : assets.filter((a) => a.assetClass === classFilter),
    [assets, classFilter]
  );

  const nonEmployeeEntries = useMemo(
    () =>
      financeEntries.filter((e) => {
        const cat = inferPaidCategory(e);
        return cat === "Assets" || cat === "Maintenance";
      }),
    [financeEntries]
  );

  const totalPages = Math.max(1, Math.ceil(filteredAssets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedAssets = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAssets.slice(start, start + PAGE_SIZE);
  }, [filteredAssets, safePage]);

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setAssetClass("computer");
    setCategory("Laptop");
    setSerialOrTag("");
    setLocation("");
    setAssignedTo("");
    setPurchaseDate(new Date().toISOString().slice(0, 10));
    setPurchaseValueInr("");
    setCurrentValueInr("");
    setStatus("active");
    setShowForm(false);
  };

  const openEditForm = (asset: AssetRecord) => {
    setEditingId(asset.id);
    setName(asset.name);
    setAssetClass(asset.assetClass);
    setCategory(asset.category);
    setSerialOrTag(asset.serialOrTag ?? "");
    setLocation(asset.location ?? "");
    setAssignedTo(asset.assignedTo ?? "");
    setPurchaseDate(asset.purchaseDate.slice(0, 10));
    setPurchaseValueInr(String(asset.purchaseValueCents / 100));
    setCurrentValueInr(
      String(
        (asset.currentValueCents > 0
          ? asset.currentValueCents
          : asset.purchaseValueCents) / 100
      )
    );
    setStatus(asset.status);
    setShowForm(true);
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const purchaseNum = Number(purchaseValueInr);
    const currentNum = currentValueInr ? Number(currentValueInr) : purchaseNum;
    if (!Number.isFinite(purchaseNum) || purchaseNum < 0) {
      toast.error("Invalid value", "Enter a valid purchase value in INR.");
      return;
    }

    const isEdit = Boolean(editingId);
    setSaving(true);
    try {
      const response = await fetch(
        editingId ? `/api/admin/assets/${editingId}` : "/api/admin/assets",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            assetClass,
            category: category.trim(),
            serialOrTag: serialOrTag.trim() || null,
            location: location.trim() || null,
            assignedTo: assignedTo.trim() || null,
            purchaseDate,
            purchaseValueCents: Math.round(purchaseNum * 100),
            currentValueCents: Math.round(Math.max(0, currentNum) * 100),
            status,
          }),
        }
      );
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          isEdit ? "Could not update asset" : "Could not save asset",
          parseApiError(data, "Please check asset details and try again.")
        );
        return;
      }
      resetForm();
      await onDataChange();
      toast.success(
        isEdit ? "Asset updated" : "Asset saved",
        isEdit ? "Changes saved to registry." : "Added to PostgreSQL registry."
      );
    } catch {
      toast.error("Connection error", "Unable to reach assets API.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, assetName: string) {
    setDeletingId(id);
    try {
      const response = await fetch(`/api/admin/assets/${id}`, {
        method: "DELETE",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error("Delete failed", parseApiError(data, "Unable to delete asset."));
        return;
      }
      await onDataChange();
      toast.success("Asset deleted", `${assetName} removed.`);
    } catch {
      toast.error("Connection error", "Unable to reach assets API.");
    } finally {
      setDeletingId(null);
    }
  }

  const totalPurchaseCents = s.assetPurchaseTotalCents;
  const totalCurrentCents = s.totalAssetsValueCents;
  const depreciationCents = totalPurchaseCents - totalCurrentCents;

  const cards = [
    {
      label: "Total Asset Value",
      value: formatCurrency(totalCurrentCents),
      sub: `Cost ${formatCurrency(totalPurchaseCents)}${
        depreciationCents !== 0
          ? ` · ${depreciationCents > 0 ? "−" : "+"}${formatCurrency(Math.abs(depreciationCents))} adj.`
          : ""
      }`,
      icon: Boxes,
    },
    {
      label: "Computers",
      value: formatCurrency(s.computersValueCents),
      sub: `${s.computersCount} ${s.computersCount === 1 ? "device" : "devices"}`,
      icon: Laptop,
    },
    {
      label: "Movable Assets",
      value: formatCurrency(s.movableAssetsValueCents),
      sub: `${s.movableAssetsCount} ${s.movableAssetsCount === 1 ? "item" : "items"}`,
      icon: Armchair,
    },
    {
      label: "Immovable Assets",
      value: formatCurrency(s.immovableAssetsValueCents),
      sub: `${s.immovableAssetsCount} ${s.immovableAssetsCount === 1 ? "deposit" : "deposits"}`,
      icon: Building,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, sub, icon: Icon }) => (
          <Card key={label} className="rounded-2xl border-slate-200/90">
            <CardContent className="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-slate-500">
                  {label}
                </p>
                <Icon className="h-4 w-4 shrink-0 text-[#0B5FFF]" aria-hidden="true" />
              </div>
              <p className="mt-2 truncate text-xl font-semibold text-[#0A2540] tabular-nums">
                {value}
              </p>
              <p className="mt-1 truncate text-[11px] text-slate-500">{sub}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card className="rounded-2xl border-slate-200/90">
        <CardHeader className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Computers, Movable &amp; Immovable Assets</CardTitle>
            <Badge variant="neutral">{filteredAssets.length}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "computer", label: "Computers" },
                  { id: "movable", label: "Movable" },
                  { id: "immovable", label: "Immovable" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setClassFilter(tab.id);
                    setPage(1);
                  }}
                  className={`min-h-9 rounded-lg px-3 text-xs font-medium transition-colors sm:min-h-7 ${
                    classFilter === tab.id
                      ? "bg-white text-[#0A2540] shadow-xs"
                      : "text-slate-600 hover:text-[#0A2540]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => (showForm ? resetForm() : setShowForm(true))}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0B5FFF] px-3.5 text-xs font-medium text-white hover:bg-[#0042C7] sm:min-h-9 sm:rounded-lg"
            >
              {showForm ? (
                <>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Close
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Asset
                </>
              )}
            </button>
          </div>
        </CardHeader>

        {showForm && (
          <div className="border-b border-slate-100 bg-blue-50/30 p-5">
            <form
              onSubmit={handleSubmit}
              className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="space-y-1">
                <label htmlFor="ast-name" className="text-xs font-medium text-slate-700">
                  Asset Name
                </label>
                <input
                  id="ast-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="MacBook Pro 14, Office Desk..."
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ast-class" className="text-xs font-medium text-slate-700">
                  Asset Type
                </label>
                <select
                  id="ast-class"
                  value={assetClass}
                  onChange={(e) => {
                    const next = e.target.value as AssetClass;
                    setAssetClass(next);
                    if (next === "computer") setCategory("Laptop");
                    else if (next === "movable") setCategory("Furniture");
                    else setCategory("Office Leasehold");
                  }}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="computer">Computer</option>
                  <option value="movable">Movable Asset</option>
                  <option value="immovable">Immovable Asset</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="ast-cat" className="text-xs font-medium text-slate-700">
                  Category
                </label>
                <input
                  id="ast-cat"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ast-serial" className="text-xs font-medium text-slate-700">
                  Serial / Tag No.
                </label>
                <input
                  id="ast-serial"
                  value={serialOrTag}
                  onChange={(e) => setSerialOrTag(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ast-assigned" className="text-xs font-medium text-slate-700">
                  Assigned To
                </label>
                <input
                  id="ast-assigned"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ast-loc" className="text-xs font-medium text-slate-700">
                  Location
                </label>
                <input
                  id="ast-loc"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ast-date" className="text-xs font-medium text-slate-700">
                  Purchase Date
                </label>
                <input
                  id="ast-date"
                  type="date"
                  required
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ast-status" className="text-xs font-medium text-slate-700">
                  Status
                </label>
                <select
                  id="ast-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AssetStatus)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                >
                  <option value="active">Active</option>
                  <option value="in_repair">In Repair</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="ast-pval" className="text-xs font-medium text-slate-700">
                  Purchase Value (INR)
                </label>
                <input
                  id="ast-pval"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={purchaseValueInr}
                  onChange={(e) => setPurchaseValueInr(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="ast-cval" className="text-xs font-medium text-slate-700">
                  Current Value (INR)
                </label>
                <input
                  id="ast-cval"
                  type="number"
                  min={0}
                  step="0.01"
                  value={currentValueInr}
                  onChange={(e) => setCurrentValueInr(e.target.value)}
                  placeholder="Defaults to purchase"
                  className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-base text-[#0A2540] focus:border-[#0B5FFF] focus:outline-none sm:min-h-10 sm:text-sm"
                />
              </div>
              <div className="flex items-end justify-end sm:col-span-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0A2540] px-5 text-sm font-medium text-white hover:bg-[#133557] disabled:opacity-60 sm:min-h-10"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {editingId ? "Update Asset" : "Save Asset"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Asset</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Assigned / Location</th>
                <th className="px-5 py-3">Purchased</th>
                <th className="px-5 py-3 text-right">Purchase Cost</th>
                <th className="px-5 py-3 text-right">Current Value</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAssets.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No assets recorded in this period or category.
                  </td>
                </tr>
              ) : (
                pagedAssets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0A2540]">{asset.name}</p>
                      <p className="text-xs text-slate-500">
                        {[asset.category, asset.serialOrTag]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          asset.assetClass === "computer"
                            ? "info"
                            : asset.assetClass === "immovable"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {formatStatusLabel(asset.assetClass)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <p>{asset.assignedTo || "Unassigned"}</p>
                      <p className="text-slate-400">
                        {asset.location || "No location"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {formatDate(asset.purchaseDate)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-slate-600 tabular-nums">
                      {formatCurrency(asset.purchaseValueCents)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#0A2540] tabular-nums">
                      {formatCurrency(
                        asset.currentValueCents > 0
                          ? asset.currentValueCents
                          : asset.purchaseValueCents
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge
                        variant={
                          asset.status === "active"
                            ? "success"
                            : asset.status === "in_repair"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {formatStatusLabel(asset.status)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditForm(asset)}
                          aria-label={`Edit ${asset.name}`}
                          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-blue-50 hover:text-[#0B5FFF]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === asset.id}
                          onClick={() => handleDelete(asset.id, asset.name)}
                          aria-label={`Delete ${asset.name}`}
                          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
                        >
                          {deletingId === asset.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          totalItems={filteredAssets.length}
          pageSize={PAGE_SIZE}
          currentPage={safePage}
          onPageChange={setPage}
        />
      </Card>

      <AdminFinanceLedger
        scope="company"
        title="Assets & Maintenance Expenses"
        entries={nonEmployeeEntries}
        allowedTypes={["paid", "pending_payable"]}
        onDataChange={onDataChange}
      />
    </div>
  );
}
