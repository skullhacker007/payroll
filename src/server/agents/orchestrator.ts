import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { getServerEnv, isAiConfigured } from "@/lib/env";
import { AGENT_BLUEPRINTS, type AgentBlueprint } from "./registry";

export interface AgentTaskResult {
  agentId: string;
  agentName: string;
  status: "completed" | "awaiting_approval" | "simulated";
  summary: string;
  modelUsed: string;
  requiresApproval: boolean;
}

/**
 * Executes an AI employee task via Vercel AI SDK + Google Gemini.
 * Falls back cleanly to deterministic simulation mode until
 * GOOGLE_GENERATIVE_AI_API_KEY is added to .env.local.
 */
export async function runAgentTask(params: {
  agentId: string;
  taskPrompt: string;
  actionType: string;
}): Promise<AgentTaskResult> {
  const blueprint: AgentBlueprint | undefined = AGENT_BLUEPRINTS.find(
    (a) => a.id === params.agentId
  );

  if (!blueprint) {
    throw new Error(`Unknown agent ID: ${params.agentId}`);
  }

  const requiresApproval = blueprint.requiresHumanApprovalFor.includes(
    params.actionType
  );

  if (!isAiConfigured()) {
    return {
      agentId: blueprint.id,
      agentName: blueprint.name,
      status: requiresApproval ? "awaiting_approval" : "simulated",
      summary: `[Simulation mode] ${blueprint.name} prepared "${params.actionType}". Add GOOGLE_GENERATIVE_AI_API_KEY to enable live Gemini execution.`,
      modelUsed: "local-simulator",
      requiresApproval,
    };
  }

  const env = getServerEnv();
  const modelName = blueprint.model || env.GEMINI_MODEL;

  const { text } = await generateText({
    model: google(modelName),
    system: `You are ${blueprint.name}, ${blueprint.role} in the ${blueprint.department} department of an AI-first payroll company. Be concise, precise, and never bypass human approval before moving money.`,
    prompt: params.taskPrompt,
  });

  return {
    agentId: blueprint.id,
    agentName: blueprint.name,
    status: requiresApproval ? "awaiting_approval" : "completed",
    summary: text,
    modelUsed: modelName,
    requiresApproval,
  };
}
