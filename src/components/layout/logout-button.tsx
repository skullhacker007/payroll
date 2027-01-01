"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { parseApiError } from "@/lib/api-toast";

export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        toast.error(
          "Sign-out failed",
          parseApiError(data, "Unable to sign out. Please try again.")
        );
        return;
      }
      toast.success("Signed out", "Your session has been closed.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error(
        "Connection error",
        "Unable to reach the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={
        className ??
        "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60"
      }
    >
      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
      {loading ? "Signing out..." : "Sign out"}
    </button>
  );
}
