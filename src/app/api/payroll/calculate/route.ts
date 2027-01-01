import { NextResponse } from "next/server";
import { calculatePayrollRequestSchema } from "@/lib/validators/payroll";
import { calculatePayrollRun } from "@/server/services/payroll-engine";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = calculatePayrollRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid payroll calculation request",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const result = calculatePayrollRun(parsed.data);
  return NextResponse.json(result, { status: 200 });
}
