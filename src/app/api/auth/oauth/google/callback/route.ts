import { NextResponse } from "next/server";

// SSO sign-in is disabled; only standard email & password authentication is allowed.
export async function GET() {
  return NextResponse.json(
    { error: "SSO sign-in is disabled" },
    { status: 403, headers: { "Cache-Control": "no-store" } }
  );
}
