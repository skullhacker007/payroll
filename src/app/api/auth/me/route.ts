import { NextResponse } from "next/server";
import { getRequestSession } from "@/server/auth/session";
import { findUserById } from "@/server/auth/user-store";

export async function GET(request: Request) {
  const session = await getRequestSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthenticated" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const user = findUserById(session.userId);
  return NextResponse.json(
    {
      session: {
        userId: session.userId,
        email: session.email,
        name: session.name,
        role: session.role,
        department: session.department,
        expiresAt: session.exp,
      },
      user: user ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
