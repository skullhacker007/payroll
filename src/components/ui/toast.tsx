"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: string;
  variant: ToastVariant;
  durationMs: number;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_TOASTS = 4;
const DEFAULT_DURATION: Record<ToastVariant, number> = {
  success: 3500,
  info: 4000,
  warning: 5000,
  error: 5500,
};

const VARIANT_META: Record<
  ToastVariant,
  { icon: typeof CheckCircle2; iconBg: string; iconText: string; bar: string }
> = {
  success: {
    icon: CheckCircle2,
    iconBg: "bg-emerald-50",
    iconText: "text-emerald-600",
    bar: "bg-emerald-500",
  },
  error: {
    icon: AlertCircle,
    iconBg: "bg-red-50",
    iconText: "text-red-600",
    bar: "bg-red-500",
  },
  warning: {
    icon: AlertTriangle,
    iconBg: "bg-amber-50",
    iconText: "text-amber-600",
    bar: "bg-amber-500",
  },
  info: {
    icon: Info,
    iconBg: "bg-blue-50",
    iconText: "text-[#0B5FFF]",
    bar: "bg-[#0B5FFF]",
  },
};

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { icon: Icon, iconBg, iconText, bar } = VARIANT_META[item.variant];
  const isUrgent = item.variant === "error" || item.variant === "warning";

  useEffect(() => {
    if (paused) return;
    timerRef.current = setTimeout(() => onDismiss(item.id), item.durationMs);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [item.id, item.durationMs, paused, onDismiss]);

  return (
    <div
      role={isUrgent ? "alert" : "status"}
      aria-live={isUrgent ? "assertive" : "polite"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-lg shadow-slate-900/10 transition-all"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 ${bar}`}
      />
      <span
        className={`ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg} ${iconText}`}
      >
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm font-semibold leading-snug text-[#0A2540]">
          {item.title}
        </p>
        {item.description && (
          <p className="mt-0.5 text-pretty text-xs leading-relaxed text-slate-600">
            {item.description}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0A2540] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const recentKeysRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((input: ToastInput) => {
    const variant: ToastVariant = input.variant ?? "info";
    const dedupeKey = `${variant}:${input.title}:${input.description ?? ""}`;
    const now = Date.now();
    const lastSeen = recentKeysRef.current.get(dedupeKey);
    if (lastSeen && now - lastSeen < 1000) return;
    recentKeysRef.current.set(dedupeKey, now);

    const id = `${now}-${Math.random().toString(36).slice(2, 8)}`;
    const durationMs = input.durationMs ?? DEFAULT_DURATION[variant];

    setItems((prev) => [
      ...prev.slice(-(MAX_TOASTS - 1)),
      { ...input, id, variant, durationMs },
    ]);
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      success: (title, description) =>
        toast({ title, description, variant: "success" }),
      error: (title, description) =>
        toast({ title, description, variant: "error" }),
      warning: (title, description) =>
        toast({ title, description, variant: "warning" }),
      info: (title, description) =>
        toast({ title, description, variant: "info" }),
      dismiss,
    }),
    [toast, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom,0px))] z-50 flex flex-col gap-2.5 sm:inset-x-auto sm:right-5 sm:top-auto sm:w-full sm:max-w-sm"
      >
        {items.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
