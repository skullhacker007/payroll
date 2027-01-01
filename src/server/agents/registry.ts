export interface AgentBlueprint {
  id: string;
  name: string;
  role: string;
  department: string;
  description: string;
  autonomyLevel: "supervised" | "semi_autonomous" | "autonomous";
  requiresHumanApprovalFor: string[];
  model: string;
}

/**
 * Core AI employee blueprints for an agent-first payroll company.
 * Financial disbursements always require a human approval gate.
 */
export const AGENT_BLUEPRINTS: AgentBlueprint[] = [
  {
    id: "agt-calc-01",
    name: "LedgerCore Agent",
    role: "Payroll Calculation Specialist",
    department: "Payroll Ops",
    description:
      "Computes gross-to-net pay, tracks agent compute budgets, and generates balanced double-entry journal entries.",
    autonomyLevel: "semi_autonomous",
    requiresHumanApprovalFor: ["finalize_payroll_run", "release_payouts"],
    model: "gemini-2.5-pro",
  },
  {
    id: "agt-comp-02",
    name: "TaxGuard Agent",
    role: "Compliance & Tax Analyst",
    department: "Compliance",
    description:
      "Validates withholding rules, contractor classifications, and regional filing deadlines before any run is approved.",
    autonomyLevel: "semi_autonomous",
    requiresHumanApprovalFor: ["submit_tax_filing", "override_tax_rate"],
    model: "gemini-2.5-pro",
  },
  {
    id: "agt-audit-03",
    name: "AnomalyWatch Agent",
    role: "Internal Audit & Fraud Monitor",
    department: "Risk & Audit",
    description:
      "Detects unusual compensation spikes, duplicate disbursements, or runaway API spend across agent employees.",
    autonomyLevel: "autonomous",
    requiresHumanApprovalFor: ["freeze_worker_payout"],
    model: "gemini-2.5-flash",
  },
  {
    id: "agt-ops-04",
    name: "OnboardFlow Agent",
    role: "Workforce Onboarding Coordinator",
    department: "People Ops",
    description:
      "Collects worker profiles, assigns cost centers, and prepares onboarding checklists for both humans and AI agents.",
    autonomyLevel: "supervised",
    requiresHumanApprovalFor: ["activate_paid_worker"],
    model: "gemini-2.5-flash",
  },
];
