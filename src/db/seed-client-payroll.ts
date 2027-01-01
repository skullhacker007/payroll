import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { calculatePayrollRun } from "../server/services/payroll-engine";
import * as schema from "./schema";

config({ path: ".env.local" });
config();

const DIRECT_EMPLOYEES = [
  {
    name: "A. Chowdary",
    email: "admin@vetanam.in",
    role: "Founder & Approval Authority",
    department: "Executive",
    compensationCents: 25_000_000,
  },
  {
    name: "Priya Nair",
    email: "priya.nair@vetanam.in",
    role: "Senior Software Engineer",
    department: "Engineering",
    compensationCents: 12_500_000,
  },
  {
    name: "Siddharth Kulkarni",
    email: "siddharth.k@vetanam.in",
    role: "Payroll Operations Lead",
    department: "Finance",
    compensationCents: 9_500_000,
  },
  {
    name: "Anjali Sharma",
    email: "anjali.sharma@vetanam.in",
    role: "HR Manager",
    department: "People Ops",
    compensationCents: 8_500_000,
  },
  {
    name: "Rohan Verma",
    email: "rohan.verma@vetanam.in",
    role: "Operations Analyst",
    department: "Operations",
    compensationCents: 7_000_000,
  },
];

const CLIENT_EMPLOYEE_MAP: Record<
  string,
  Array<{
    name: string;
    email: string;
    role: string;
    department: string;
    compensationCents: number;
  }>
> = {
  "Deccan Logistics Pvt Ltd": [
    {
      name: "Rajeshwari Rao",
      email: "rajeshwari@deccanlogistics.in",
      role: "Fleet Coordinator",
      department: "Logistics",
      compensationCents: 4_800_000,
    },
    {
      name: "Mahesh Babu",
      email: "mahesh@deccanlogistics.in",
      role: "Dispatch Supervisor",
      department: "Operations",
      compensationCents: 5_200_000,
    },
    {
      name: "Deepak Tiwari",
      email: "deepak@deccanlogistics.in",
      role: "Warehouse Manager",
      department: "Operations",
      compensationCents: 6_500_000,
    },
    {
      name: "Lakshmi Menon",
      email: "lakshmi@deccanlogistics.in",
      role: "Billing Executive",
      department: "Finance",
      compensationCents: 4_500_000,
    },
    {
      name: "Sandeep Reddy",
      email: "sandeep@deccanlogistics.in",
      role: "Route Planner",
      department: "Logistics",
      compensationCents: 5_000_000,
    },
  ],
  "Narmada Health Systems": [
    {
      name: "Dr. Arjun Patel",
      email: "arjun@narmadahealth.in",
      role: "Clinical Coordinator",
      department: "Medical",
      compensationCents: 11_000_000,
    },
    {
      name: "Sneha Deshpande",
      email: "sneha@narmadahealth.in",
      role: "Nursing Supervisor",
      department: "Medical",
      compensationCents: 6_800_000,
    },
    {
      name: "Kiran Joshi",
      email: "kiran@narmadahealth.in",
      role: "Lab Technician",
      department: "Diagnostics",
      compensationCents: 4_600_000,
    },
    {
      name: "Pooja Gupta",
      email: "pooja@narmadahealth.in",
      role: "Patient Relations Officer",
      department: "Operations",
      compensationCents: 4_400_000,
    },
    {
      name: "Harish Nair",
      email: "harish@narmadahealth.in",
      role: "Medical Billing Analyst",
      department: "Finance",
      compensationCents: 5_200_000,
    },
  ],
  "Kaveri Cloud Labs": [
    {
      name: "Aditya Iyer",
      email: "aditya@kavericloud.in",
      role: "Backend Engineer",
      department: "Engineering",
      compensationCents: 11_500_000,
    },
    {
      name: "Neha Kulkarni",
      email: "neha@kavericloud.in",
      role: "Frontend Engineer",
      department: "Engineering",
      compensationCents: 10_500_000,
    },
    {
      name: "Varun Krishnan",
      email: "varun@kavericloud.in",
      role: "DevOps Specialist",
      department: "Engineering",
      compensationCents: 12_000_000,
    },
    {
      name: "Divya Bhat",
      email: "divya@kavericloud.in",
      role: "QA Automation Lead",
      department: "Quality",
      compensationCents: 8_500_000,
    },
    {
      name: "Tanmay Mehta",
      email: "tanmay@kavericloud.in",
      role: "Product Analyst",
      department: "Product",
      compensationCents: 9_000_000,
    },
  ],
};

async function run() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing.");

  const sql = postgres(url, { max: 1, prepare: false, fetch_types: false });
  const db = drizzle(sql, { schema });

  try {
    const [org] = await db
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.slug, "vetanam-india"))
      .limit(1);
    if (!org) throw new Error("Organization vetanam-india not found.");

    // 1. Seed 5 Direct (our own) employees with client_id = null
    for (const emp of DIRECT_EMPLOYEES) {
      const [existing] = await db
        .select()
        .from(schema.workers)
        .where(eq(schema.workers.email, emp.email))
        .limit(1);

      if (!existing) {
        await db.insert(schema.workers).values({
          organizationId: org.id,
          clientId: null,
          ...emp,
          type: "human",
          status: "active",
          autonomyLevel: "autonomous",
        });
        console.log("Added direct employee:", emp.name);
      } else {
        await db
          .update(schema.workers)
          .set({ clientId: null, compensationCents: emp.compensationCents })
          .where(eq(schema.workers.id, existing.id));
      }
    }

    // 2. Ensure the 3 target clients exist and each has exactly 5 employees
    const clientRows = await db
      .select()
      .from(schema.clients)
      .where(eq(schema.clients.organizationId, org.id));

    const targetClients = Object.keys(CLIENT_EMPLOYEE_MAP);
    const activeClientPayrollTotals: Array<{
      clientName: string;
      employeeCount: number;
      grossCents: number;
    }> = [];

    for (const clientName of targetClients) {
      const client = clientRows.find((c) => c.name === clientName);
      if (!client) {
        console.warn("Skipping missing client:", clientName);
        continue;
      }

      const roster = CLIENT_EMPLOYEE_MAP[clientName];
      let groupGross = 0;

      for (const emp of roster) {
        groupGross += emp.compensationCents;
        const [existing] = await db
          .select()
          .from(schema.workers)
          .where(eq(schema.workers.email, emp.email))
          .limit(1);

        if (!existing) {
          await db.insert(schema.workers).values({
            organizationId: org.id,
            clientId: client.id,
            ...emp,
            type: "human",
            status: "active",
            autonomyLevel: "autonomous",
          });
          console.log(`Added ${clientName} employee:`, emp.name);
        } else {
          await db
            .update(schema.workers)
            .set({
              clientId: client.id,
              compensationCents: emp.compensationCents,
            })
            .where(eq(schema.workers.id, existing.id));
        }
      }

      // Sync client employeeCount to exact 5 employees
      await db
        .update(schema.clients)
        .set({ employeeCount: roster.length, updatedAt: new Date() })
        .where(eq(schema.clients.id, client.id));

      activeClientPayrollTotals.push({
        clientName,
        employeeCount: roster.length,
        grossCents: groupGross,
      });
    }

    // 3. Recalculate January 2027 payroll run & balanced double-entry ledger
    const allHumanWorkers = (
      await db
        .select()
        .from(schema.workers)
        .where(eq(schema.workers.organizationId, org.id))
    ).filter((w) => w.type === "human");

    const calc = calculatePayrollRun({
      periodLabel: "January 2027",
      currency: "INR",
      lines: allHumanWorkers.map((w) => ({
        workerId: w.id,
        workerName: w.name,
        workerType: "human",
        grossCents: w.compensationCents,
        taxRateBps: w.email === "admin@vetanam.in" ? 2000 : w.compensationCents >= 10_000_000 ? 1000 : 500,
        deductionsCents: Math.round(w.compensationCents * 0.048),
      })),
    });

    const runs = await db
      .select()
      .from(schema.payrollRuns)
      .where(eq(schema.payrollRuns.organizationId, org.id));

    const janRun = runs.find((r) => r.periodLabel === "January 2027");
    if (janRun) {
      await db
        .update(schema.payrollRuns)
        .set({
          grossTotalCents: calc.grossTotalCents,
          taxTotalCents: calc.taxTotalCents + calc.deductionsTotalCents,
          netTotalCents: calc.netTotalCents,
          status: "awaiting_approval",
        })
        .where(eq(schema.payrollRuns.id, janRun.id));

      await db
        .delete(schema.ledgerEntries)
        .where(eq(schema.ledgerEntries.payrollRunId, janRun.id));

      await db.insert(schema.ledgerEntries).values(
        calc.ledgerEntries.map((entry) => ({
          organizationId: org.id,
          payrollRunId: janRun.id,
          accountCode: entry.accountCode,
          accountName:
            entry.accountCode === "2200"
              ? "TDS Withholding Payable"
              : entry.accountCode === "2300"
                ? "EPF & PT Statutory Payable"
                : entry.accountName,
          entryType: entry.entryType,
          amountCents: entry.amountCents,
          currency: "INR",
          memo: entry.memo,
        }))
      );

      // 4. Replace approvals with clean HR pre-payment approval gates (Direct + 3 Clients)
      const hrWorker =
        allHumanWorkers.find((w) => w.email === "anjali.sharma@vetanam.in") ??
        allHumanWorkers[0];

      await db
        .delete(schema.agentApprovals)
        .where(eq(schema.agentApprovals.payrollRunId, janRun.id));

      const directGross = allHumanWorkers
        .filter((w) => !w.clientId)
        .reduce((sum, w) => sum + w.compensationCents, 0);

      await db.insert(schema.agentApprovals).values([
        {
          organizationId: org.id,
          agentId: hrWorker.id,
          payrollRunId: janRun.id,
          action: "hr_approve_direct_payroll",
          summary:
            "HR Pre-Payment Approval: Dot Phoenix Solutions (5 Employees) January 2027 payroll verified and awaiting sign-off before disbursement.",
          amountCents: directGross,
          riskLevel: "high",
          status: "pending",
        },
        ...activeClientPayrollTotals.map((cg) => ({
          organizationId: org.id,
          agentId: hrWorker.id,
          payrollRunId: janRun.id,
          action: `hr_approve_client:${cg.clientName}`,
          summary: `HR Pre-Payment Approval: ${cg.clientName} (${cg.employeeCount} employees) January 2027 client payroll awaiting HR sign-off before payment.`,
          amountCents: cg.grossCents,
          riskLevel: "medium" as const,
          status: "pending" as const,
        })),
      ]);
    }

    console.log(
      `Done! Total employees: ${allHumanWorkers.length} (Direct: ${allHumanWorkers.filter((w) => !w.clientId).length}, Clients: ${allHumanWorkers.filter((w) => w.clientId).length}).`
    );
  } finally {
    await sql.end();
  }
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
