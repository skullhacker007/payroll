import { NextResponse } from "next/server";
import { requireAdminRead, handleDbError } from "@/server/security/admin-api";
import { getAdminDashboardSnapshot } from "@/server/services/admin-dashboard";

export async function GET(request: Request) {
  const auth = await requireAdminRead(request);
  if (!auth.ok) return auth.response;

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error("Dashboard database query timed out"));
      }, 12_000);
    });
    const snapshot = await Promise.race([
      getAdminDashboardSnapshot(),
      timeoutPromise,
    ]);
    return NextResponse.json(snapshot, { status: 200 });
  } catch (error) {
    return handleDbError(error, "Unable to load admin dashboard.");
  } finally {
    if (timer) clearTimeout(timer);
  }
}
