import { NextResponse } from "next/server";
import { isAiConfigured, isDbConfigured } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "agent-payroll-platform",
    timestamp: new Date().toISOString(),
    checks: {
      databaseConfigured: isDbConfigured(),
      aiProviderConfigured: isAiConfigured(),
    },
  });
}
