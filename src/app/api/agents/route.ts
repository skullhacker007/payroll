import { NextResponse } from "next/server";
import { registerAgentSchema } from "@/lib/validators/agent";
import { AGENT_BLUEPRINTS } from "@/server/agents/registry";

export async function GET() {
  return NextResponse.json({
    agents: AGENT_BLUEPRINTS,
    total: AGENT_BLUEPRINTS.length,
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = registerAgentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid agent payload",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      message: "Agent specification validated (connect DATABASE_URL to persist).",
      agent: {
        id: `agt-${Date.now()}`,
        ...parsed.data,
        status: "active",
      },
    },
    { status: 201 }
  );
}
