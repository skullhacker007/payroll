import { Loader2 } from "lucide-react";

export default function AdminLoading() {
  return (
    <div className="space-y-6" role="status" aria-live="polite" aria-busy="true">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="h-8 w-52 animate-pulse rounded-lg bg-slate-200/80" />
          <div className="h-4 w-72 max-w-full animate-pulse rounded bg-slate-200/60" />
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#0B5FFF]" aria-hidden="true" />
          <span>Loading...</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl bg-slate-200/70"
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60 lg:col-span-7" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60 lg:col-span-5" />
      </div>
    </div>
  );
}
