import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { calculatePayrollRun } from "../server/services/payroll-engine";
import * as schema from "./schema";

config({ path: ".env.local" });
config();

const ORG_SLUG = "vetanam-india";

async function seed() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is missing in environment.");
  }

  const sql = postgres(url, { max: 1, prepare: false });
  const db = drizzle(sql, { schema });

  try {
    // 1. Organization (idempotent)
    let [org] = await db
      .select()
      .from(schema.organizations)
      .where(eq(schema.organizations.slug, ORG_SLUG));

    if (!org) {
      [org] = await db
        .insert(schema.organizations)
        .values({
          name: "VETANAM Technologies Pvt Ltd",
          slug: ORG_SLUG,
          defaultCurrency: "INR",
          taxJurisdiction: "IN",
        })
        .returning();
      console.log("Created organization:", org.name);
    } else {
      console.log("Organization exists:", org.name);
    }

    // 2. Manual human employees only (idempotent by email)
    const employeeSeeds = [
      {
        name: "A. Chowdary",
        email: "admin@vetanam.in",
        role: "Founder & Approval Authority",
        department: "Executive",
        type: "human" as const,
        status: "active" as const,
        autonomyLevel: "autonomous" as const,
        compensationCents: 25_000_000,
      },
      {
        name: "Priya Nair",
        email: "priya.nair@vetanam.in",
        role: "Senior Software Engineer",
        department: "Engineering",
        type: "human" as const,
        status: "active" as const,
        autonomyLevel: "autonomous" as const,
        compensationCents: 12_500_000,
      },
      {
        name: "Siddharth Kulkarni",
        email: "siddharth.k@vetanam.in",
        role: "Payroll Operations Lead",
        department: "Finance",
        type: "human" as const,
        status: "active" as const,
        autonomyLevel: "autonomous" as const,
        compensationCents: 9_500_000,
      },
    ];

    const seededEmployees: Array<typeof schema.workers.$inferSelect> = [];
    for (const emp of employeeSeeds) {
      let [row] = await db
        .select()
        .from(schema.workers)
        .where(eq(schema.workers.email, emp.email));

      if (!row) {
        [row] = await db
          .insert(schema.workers)
          .values({
            organizationId: org.id,
            ...emp,
          })
          .returning();
        console.log("Created employee:", row.name);
      }
      seededEmployees.push(row);
    }

    const adminEmp = seededEmployees[0];
    const financeEmp = seededEmployees[2];

    // 3. Payroll runs + double-entry ledger entries (seed once if empty)
    const existingRuns = await db
      .select()
      .from(schema.payrollRuns)
      .where(eq(schema.payrollRuns.organizationId, org.id));

    if (existingRuns.length === 0) {
      const tdsByEmail: Record<string, number> = {
        "admin@vetanam.in": 2000,
        "priya.nair@vetanam.in": 572,
        "siddharth.k@vetanam.in": 500,
      };
      const statByEmail: Record<string, number> = {
        "admin@vetanam.in": 20_000,
        "priya.nair@vetanam.in": 620_000,
        "siddharth.k@vetanam.in": 480_000,
      };

      const runDefs = [
        {
          periodLabel: "November 2026",
          periodStart: new Date("2026-11-01T00:00:00Z"),
          periodEnd: new Date("2026-11-30T23:59:59Z"),
          payDate: new Date("2026-11-30T00:00:00Z"),
          status: "paid" as const,
        },
        {
          periodLabel: "December 2026",
          periodStart: new Date("2026-12-01T00:00:00Z"),
          periodEnd: new Date("2026-12-31T23:59:59Z"),
          payDate: new Date("2026-12-31T00:00:00Z"),
          status: "paid" as const,
        },
        {
          periodLabel: "January 2027",
          periodStart: new Date("2027-01-01T00:00:00Z"),
          periodEnd: new Date("2027-01-31T23:59:59Z"),
          payDate: new Date("2027-01-31T00:00:00Z"),
          status: "awaiting_approval" as const,
        },
      ];

      let janRunId = "";
      let janGross = 0;
      let execTax = 0;

      for (const def of runDefs) {
        const calc = calculatePayrollRun({
          periodLabel: def.periodLabel,
          currency: "INR",
          lines: seededEmployees.map((emp) => ({
            workerId: emp.id,
            workerName: emp.name,
            workerType: "human",
            grossCents: emp.compensationCents,
            taxRateBps: tdsByEmail[emp.email ?? ""] ?? 0,
            deductionsCents: statByEmail[emp.email ?? ""] ?? 0,
          })),
        });

        const [run] = await db
          .insert(schema.payrollRuns)
          .values({
            organizationId: org.id,
            periodLabel: def.periodLabel,
            periodStart: def.periodStart,
            periodEnd: def.periodEnd,
            payDate: def.payDate,
            status: def.status,
            grossTotalCents: calc.grossTotalCents,
            taxTotalCents: calc.taxTotalCents + calc.deductionsTotalCents,
            netTotalCents: calc.netTotalCents,
            preparedByAgentId: financeEmp.id,
            approvedByUserId: def.status === "paid" ? adminEmp.id : null,
          })
          .returning();

        if (def.periodLabel === "January 2027") {
          janRunId = run.id;
          janGross = calc.grossTotalCents;
          execTax =
            calc.payslips.find((p) => p.workerId === adminEmp.id)
              ?.taxWithheldCents ?? 0;

          await db.insert(schema.ledgerEntries).values(
            calc.ledgerEntries.map((entry) => ({
              organizationId: org.id,
              payrollRunId: run.id,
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
        }
      }

      if (janRunId) {
        await db.insert(schema.agentApprovals).values([
          {
            organizationId: org.id,
            agentId: financeEmp.id,
            payrollRunId: janRunId,
            action: "finalize_payroll_run",
            summary:
              "January 2027 India payroll prepared with EPF, PT & TDS calculations and balanced double-entry journal. Ready for admin sign-off before NEFT payouts.",
            amountCents: janGross,
            riskLevel: "high",
            status: "pending",
          },
          {
            organizationId: org.id,
            agentId: financeEmp.id,
            payrollRunId: janRunId,
            action: "verify_tds_regime",
            summary:
              "FY 2026-27 Income Tax regime TDS check queued for executive payroll line.",
            amountCents: execTax,
            riskLevel: "medium",
            status: "pending",
          },
        ]);
      }

      console.log("Seeded 3 payroll runs, balanced ledger entries, and 2 approvals.");
    }

    // 4. Job Requisitions
    const existingReqs = await db
      .select()
      .from(schema.jobRequisitions)
      .where(eq(schema.jobRequisitions.organizationId, org.id));

    let seededReqs = existingReqs;
    if (existingReqs.length === 0) {
      seededReqs = await db
        .insert(schema.jobRequisitions)
        .values([
          {
            organizationId: org.id,
            title: "Payroll Compliance Specialist",
            department: "Compliance",
            location: "Bengaluru · Hybrid",
            employmentType: "Full-Time",
            priority: "high",
            openings: 1,
            applicants: 18,
            hiringManager: "A. Chowdary",
            status: "open",
          },
          {
            organizationId: org.id,
            title: "Senior Platform Engineer",
            department: "Engineering",
            location: "Hyderabad · Remote",
            employmentType: "Full-Time",
            priority: "high",
            openings: 2,
            applicants: 34,
            hiringManager: "Priya Nair",
            status: "open",
          },
          {
            organizationId: org.id,
            title: "Client Success Manager",
            department: "Operations",
            location: "Mumbai · Hybrid",
            employmentType: "Full-Time",
            priority: "medium",
            openings: 1,
            applicants: 12,
            hiringManager: "A. Chowdary",
            status: "closing_soon",
          },
          {
            organizationId: org.id,
            title: "HR People Partner",
            department: "People Ops",
            location: "Bengaluru · Onsite",
            employmentType: "Contract",
            priority: "low",
            openings: 1,
            applicants: 9,
            hiringManager: "Priya Nair",
            status: "open",
          },
        ])
        .returning();
      console.log("Seeded 4 job requisitions.");
    }

    // 5. Candidates
    const existingCandidates = await db
      .select()
      .from(schema.candidates)
      .where(eq(schema.candidates.organizationId, org.id));

    if (existingCandidates.length === 0) {
      const byTitle = new Map(seededReqs.map((r) => [r.title, r.id]));
      await db.insert(schema.candidates).values([
        {
          organizationId: org.id,
          requisitionId: byTitle.get("Payroll Compliance Specialist") ?? null,
          name: "Rohan Deshmukh",
          roleTitle: "Payroll Compliance Specialist",
          department: "Compliance",
          experienceYears: 6,
          expectedCtcAnnualCents: 180_000_000,
          stage: "offer",
          source: "Referral",
        },
        {
          organizationId: org.id,
          requisitionId: byTitle.get("Senior Platform Engineer") ?? null,
          name: "Ananya Iyer",
          roleTitle: "Senior Platform Engineer",
          department: "Engineering",
          experienceYears: 7,
          expectedCtcAnnualCents: 320_000_000,
          stage: "interview",
          source: "LinkedIn",
        },
        {
          organizationId: org.id,
          requisitionId: byTitle.get("Client Success Manager") ?? null,
          name: "Vikram Menon",
          roleTitle: "Client Success Manager",
          department: "Operations",
          experienceYears: 5,
          expectedCtcAnnualCents: 165_000_000,
          stage: "interview",
          source: "Direct",
        },
        {
          organizationId: org.id,
          requisitionId: byTitle.get("HR People Partner") ?? null,
          name: "Meera Kulkarni",
          roleTitle: "HR People Partner",
          department: "People Ops",
          experienceYears: 4,
          expectedCtcAnnualCents: 110_000_000,
          stage: "screening",
          source: "Agency",
        },
        {
          organizationId: org.id,
          requisitionId: byTitle.get("Senior Platform Engineer") ?? null,
          name: "Karthik Rao",
          roleTitle: "Senior Platform Engineer",
          department: "Engineering",
          experienceYears: 5,
          expectedCtcAnnualCents: 260_000_000,
          stage: "applied",
          source: "Direct",
        },
        {
          organizationId: org.id,
          requisitionId: byTitle.get("Payroll Compliance Specialist") ?? null,
          name: "Divya Subramanian",
          roleTitle: "Payroll Compliance Specialist",
          department: "Compliance",
          experienceYears: 8,
          expectedCtcAnnualCents: 210_000_000,
          stage: "hired",
          source: "Referral",
        },
      ]);
      console.log("Seeded 6 candidates.");
    }

    // 6. Clients
    const existingClients = await db
      .select()
      .from(schema.clients)
      .where(eq(schema.clients.organizationId, org.id));

    if (existingClients.length === 0) {
      await db.insert(schema.clients).values([
        {
          organizationId: org.id,
          name: "Deccan Logistics Pvt Ltd",
          industry: "Supply Chain",
          contactName: "Suresh Reddy",
          contactEmail: "finance@deccanlogistics.in",
          employeeCount: 142,
          monthlyRetainerCents: 14_200_000,
          nextCycleDate: new Date("2027-01-31T00:00:00Z"),
          slaHealth: "healthy",
          status: "active",
        },
        {
          organizationId: org.id,
          name: "Narmada Health Systems",
          industry: "Healthcare",
          contactName: "Dr. Kavita Joshi",
          contactEmail: "hr@narmadahealth.in",
          employeeCount: 86,
          monthlyRetainerCents: 9_800_000,
          nextCycleDate: new Date("2027-01-31T00:00:00Z"),
          slaHealth: "healthy",
          status: "active",
        },
        {
          organizationId: org.id,
          name: "Kaveri Cloud Labs",
          industry: "SaaS",
          contactName: "Nikhil Verma",
          contactEmail: "ops@kavericloud.in",
          employeeCount: 54,
          monthlyRetainerCents: 7_500_000,
          nextCycleDate: new Date("2027-01-28T00:00:00Z"),
          slaHealth: "watch",
          status: "active",
        },
        {
          organizationId: org.id,
          name: "Vindhya Manufacturing Co",
          industry: "Industrial",
          contactName: "Rajesh Sharma",
          contactEmail: "payroll@vindhyamfg.in",
          employeeCount: 210,
          monthlyRetainerCents: 19_500_000,
          nextCycleDate: new Date("2027-02-05T00:00:00Z"),
          slaHealth: "healthy",
          status: "onboarding",
        },
      ]);
      console.log("Seeded 4 client accounts.");
    }

    // 7. Leave Requests
    const existingLeaves = await db
      .select()
      .from(schema.leaveRequests)
      .where(eq(schema.leaveRequests.organizationId, org.id));

    if (existingLeaves.length === 0) {
      await db.insert(schema.leaveRequests).values([
        {
          organizationId: org.id,
          workerId: seededEmployees[1].id,
          workerName: seededEmployees[1].name,
          department: seededEmployees[1].department,
          leaveType: "Earned Leave",
          dateRange: "Jan 18 – Jan 20, 2027",
          days: 3,
          reason: "Family function in Kochi",
          status: "pending",
        },
        {
          organizationId: org.id,
          workerId: seededEmployees[0].id,
          workerName: seededEmployees[0].name,
          department: seededEmployees[0].department,
          leaveType: "Casual Leave",
          dateRange: "Jan 25, 2027",
          days: 1,
          reason: "Personal commitment",
          status: "pending",
        },
      ]);
      console.log("Seeded 2 leave requests.");
    }

    // 8. Statutory Deadlines
    const existingDeadlines = await db
      .select()
      .from(schema.statutoryDeadlines)
      .where(eq(schema.statutoryDeadlines.organizationId, org.id));

    if (existingDeadlines.length === 0) {
      await db.insert(schema.statutoryDeadlines).values([
        {
          organizationId: org.id,
          title: "TDS Monthly Deposit",
          code: "ITD-281",
          dueDate: new Date("2027-01-07T00:00:00Z"),
          owner: "Finance Team",
          status: "due_soon",
        },
        {
          organizationId: org.id,
          title: "EPF & EPS Challan Filing",
          code: "ECR-12%",
          dueDate: new Date("2027-01-15T00:00:00Z"),
          owner: "Payroll Ops",
          status: "ready",
        },
        {
          organizationId: org.id,
          title: "ESI Contribution Return",
          code: "ESIC-M",
          dueDate: new Date("2027-01-15T00:00:00Z"),
          owner: "Payroll Ops",
          status: "ready",
        },
        {
          organizationId: org.id,
          title: "Q3 TDS Return (Form 24Q)",
          code: "24Q-Q3",
          dueDate: new Date("2027-01-31T00:00:00Z"),
          owner: "A. Chowdary",
          status: "filed",
        },
      ]);
      console.log("Seeded 4 statutory deadlines.");
    }

    // 9. Audit Logs
    const existingLogs = await db
      .select()
      .from(schema.auditLogs)
      .where(eq(schema.auditLogs.organizationId, org.id));

    if (existingLogs.length === 0) {
      await db.insert(schema.auditLogs).values([
        {
          organizationId: org.id,
          actorId: financeEmp.id,
          actorName: "Finance Team",
          actorType: "human",
          action: "verify_statutory_filings",
          resource: "payroll_run:January 2027",
          outcome: "success",
        },
        {
          organizationId: org.id,
          actorId: financeEmp.id,
          actorName: "Payroll Ops",
          actorType: "human",
          action: "request_payout_approval",
          resource: "payroll_run:January 2027",
          outcome: "flagged",
        },
        {
          organizationId: org.id,
          actorId: adminEmp.id,
          actorName: "A. Chowdary",
          actorType: "human",
          action: "approve_payroll_run",
          resource: "payroll_run:December 2026",
          outcome: "success",
        },
      ]);
      console.log("Seeded 3 initial audit logs.");
    }

    console.log("Database seed completed successfully.");
  } finally {
    await sql.end();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
