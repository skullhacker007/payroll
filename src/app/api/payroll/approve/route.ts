import { NextResponse } from "next/server";
import { approveActionSchema } from "@/lib/validators/payroll";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = approveActionSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid approval decision",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    approvalId: parsed.data.approvalId,
    status: parsed.data.decision,
    reviewerNote: parsed.data.reviewerNote ?? null,
    reviewedAt: new Date().toISOString(),
    message:
      "Decision recorded in memory (connect DATABASE_URL to persist audit log).",
  });
}
