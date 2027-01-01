"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface TablePaginationProps {
  totalItems: number;
  pageSize: number;
  currentPage: number;
  onPageChange: (page: number) => void;
}

export function TablePagination({
  totalItems,
  pageSize,
  currentPage,
  onPageChange,
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:flex-row">
      <p className="tabular-nums">
        Showing <span className="font-semibold text-[#0A2540]">{start}</span>–
        <span className="font-semibold text-[#0A2540]">{end}</span> of{" "}
        <span className="font-semibold text-[#0A2540]">{totalItems}</span>
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-slate-100 px-3 font-medium text-[#0A2540] transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-8 sm:rounded-lg"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Prev
        </button>

        <span className="px-2 font-mono text-[11px] font-medium text-slate-600 tabular-nums">
          {safePage} / {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Next page"
          className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-slate-100 px-3 font-medium text-[#0A2540] transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-8 sm:rounded-lg"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
