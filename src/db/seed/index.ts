import { config } from "dotenv";
import { and, count, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  buildRuleSetFromRows,
  calculateMonthlyPayrollBreakdown,
  type StatutoryRuleSet,
} from "../../server/calculators/statutory";
import { hashPassword } from "../../server/auth/password";
import { calculatePayrollRun } from "../../server/services/payroll-engine";
import * as schema from "../schema";
import {
  ACTIVE_FY_KEY,
  assertSafeSeedEnvironment,
  ENGAGEMENT_TYPE_SEEDS,
  FY_2026_27_NEW_REGIME_SLABS,
  FY_2026_27_PARAMETERS,
  ORG_NAME,
  ORG_SLUG,
  SALARY_BAND_SEEDS,
} from "./shared";

config({ path: ".env.local" });
config();

/**
 * Sequenced, idempotent, formula-driven database seed.
 * - Seeds only base source inputs in strict FK dependency order.
 * - Derives TDS, EPF, ESI, PT, run totals, payslips, ledger entries,
 *   client headcounts, covered insurance counts, and approval amounts
 *   using shared calculators and returned row maps (no duplication).
 * - Never overwrites existing live worker salaries or ledger history.
 */
async function seed() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is missing in environment.");
  }

  const sql = postgres(url, { max: 1, prepare: false, fetch_types: false });
  const db = drizzle(sql, { schema });

  try {
    const [{ value: existingOrgCount }] = await db
      .select({ value: count() })
      .from(schema.organizations);
    assertSafeSeedEnvironment(Number(existingOrgCount));

    // Step 1: tax reference rules (no dependencies; required for formulas)
    const rules = await seedTaxRules(db);
    console.log(`[1/12] tax rules ready for FY ${ACTIVE_FY_KEY}`);

    // Step 2: hr reference lists (no dependencies)
    await seedHrReferenceLists(db);
    console.log("[2/12] hr salary bands & engagement types ready");

    // Step 3: core organization
    const org = await seedOrganization(db);
    console.log(`[3/12] organization ready: ${org.name}`);

    // Step 4: hr clients (before workers & finance_entries)
    const clientsByName = await seedClients(db, org.id);
    console.log(`[4/12] clients ready: ${clientsByName.size}`);

    // Step 5: core workers (minimal set) + agents blueprints
    const workersByEmail = await seedWorkers(db, org.id, clientsByName);
    await syncClientEmployeeCounts(db, clientsByName, workersByEmail);
    await seedAgentBlueprints(db, org.id);
    console.log(`[5/12] workers (${workersByEmail.size}) & agent blueprints ready`);

    // Step 6: core app_users (only when DEV_SEED_PASSWORD is supplied)
    await seedDevAppUsers(db, org.id, workersByEmail);

    // Step 7: employee lifecycle records (primary employee only; team_links derived at read time)
    const primaryWorker = workersByEmail.get("priya.nair@vetanam.in");
    if (primaryWorker) {
      await seedPrimaryEmployeeRecords(db, primaryWorker, rules);
      console.log("[7/12] primary employee records ready");
    }

    // Step 8: tax org deadlines & calendar
    await seedTaxOrgSchedule(db, org.id);
    console.log("[8/12] tax deadlines & calendar ready");

    // Step 9: hr requisitions -> candidates -> leave requests
    await seedHrWorkflows(db, org.id, workersByEmail);
    console.log("[9/12] hr requisitions, candidates & leaves ready");

    // Step 10: finance records (linked to clients)
    await seedFinanceRecords(db, org.id, clientsByName);
    console.log("[10/12] finance records ready");

    // Step 11: payroll runs, payslips, balanced ledger & approvals (formula-driven)
    const { janRunId, pendingApprovalId } = await seedPayrollFromRules(
      db,
      org.id,
      workersByEmail,
      rules
    );
    console.log("[11/12] payroll runs, payslips, ledger & approvals ready");

    // Step 12: core audit logs (linked to real run/approval & worker actors)
    await seedAuditLogs(db, org.id, workersByEmail, janRunId, pendingApprovalId);
    console.log("[12/12] audit logs ready");

    console.log("Sequenced seed completed cleanly.");
  } finally {
    await sql.end();
  }
}

type Db = ReturnType<typeof drizzle<typeof schema>>;

async function seedTaxRules(db: Db): Promise<StatutoryRuleSet> {
  for (const param of FY_2026_27_PARAMETERS) {
    await db
      .insert(schema.statutoryParameters)
      .values({
        fyKey: ACTIVE_FY_KEY,
        code: param.code,
        label: param.label,
        valueCents: param.valueCents,
        valueBps: param.valueBps,
        sortOrder: param.sortOrder,
      })
      .onConflictDoNothing();
  }

  const existingSlabs = await db
    .select()
    .from(schema.taxSlabs)
    .where(
      and(
        eq(schema.taxSlabs.fyKey, ACTIVE_FY_KEY),
        eq(schema.taxSlabs.regime, "new")
      )
    );

  if (existingSlabs.length === 0) {
    await db.insert(schema.taxSlabs).values(
      FY_2026_27_NEW_REGIME_SLABS.map((slab) => ({
        fyKey: ACTIVE_FY_KEY,
        regime: "new",
        sortOrder: slab.sortOrder,
        upperLimitCents: slab.upperLimitCents,
        rateBps: slab.rateBps,
      }))
    );
  }

  const paramRows = await db
    .select({
      code: schema.statutoryParameters.code,
      valueCents: schema.statutoryParameters.valueCents,
      valueBps: schema.statutoryParameters.valueBps,
    })
    .from(schema.statutoryParameters)
    .where(eq(schema.statutoryParameters.fyKey, ACTIVE_FY_KEY));

  const slabRows = await db
    .select({
      sortOrder: schema.taxSlabs.sortOrder,
      upperLimitCents: schema.taxSlabs.upperLimitCents,
      rateBps: schema.taxSlabs.rateBps,
    })
    .from(schema.taxSlabs)
    .where(
      and(
        eq(schema.taxSlabs.fyKey, ACTIVE_FY_KEY),
        eq(schema.taxSlabs.regime, "new")
      )
    );

  return buildRuleSetFromRows(ACTIVE_FY_KEY, paramRows, slabRows);
}

async function seedHrReferenceLists(db: Db) {
  for (const band of SALARY_BAND_SEEDS) {
    await db.insert(schema.salaryBands).values(band).onConflictDoNothing();
  }
  for (const et of ENGAGEMENT_TYPE_SEEDS) {
    await db.insert(schema.engagementTypes).values(et).onConflictDoNothing();
  }
}

async function seedOrganization(db: Db) {
  const [existing] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.slug, ORG_SLUG))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(schema.organizations)
    .values({
      name: ORG_NAME,
      slug: ORG_SLUG,
      defaultCurrency: "INR",
      taxJurisdiction: "IN",
    })
    .returning();
  return created;
}

async function seedClients(db: Db, organizationId: string) {
  const defs = [
    {
      name: "Deccan Logistics Pvt Ltd",
      industry: "Supply Chain",
      contactName: "Suresh Reddy",
      contactEmail: "finance@deccanlogistics.in",
      monthlyRetainerCents: 14_200_000,
      nextCycleDate: new Date("2027-01-31T00:00:00Z"),
      slaHealth: "healthy" as const,
      status: "active" as const,
    },
    {
      name: "Narmada Health Systems",
      industry: "Healthcare",
      contactName: "Dr. Kavita Joshi",
      contactEmail: "hr@narmadahealth.in",
      monthlyRetainerCents: 9_800_000,
      nextCycleDate: new Date("2027-01-31T00:00:00Z"),
      slaHealth: "healthy" as const,
      status: "active" as const,
    },
    {
      name: "Kaveri Cloud Labs",
      industry: "SaaS",
      contactName: "Nikhil Verma",
      contactEmail: "ops@kavericloud.in",
      monthlyRetainerCents: 7_500_000,
      nextCycleDate: new Date("2027-01-28T00:00:00Z"),
      slaHealth: "watch" as const,
      status: "active" as const,
    },
  ];

  const existing = await db
    .select()
    .from(schema.clients)
    .where(eq(schema.clients.organizationId, organizationId));

  const byName = new Map(existing.map((c) => [c.name, c]));
  for (const def of defs) {
    if (byName.has(def.name)) continue;
    const [created] = await db
      .insert(schema.clients)
      .values({ organizationId, employeeCount: 0, ...def })
      .returning();
    byName.set(created.name, created);
  }
  return byName;
}

async function seedWorkers(
  db: Db,
  organizationId: string,
  clientsByName: Map<string, typeof schema.clients.$inferSelect>
) {
  const defs = [
    // Direct employees (clientId = null)
    {
      clientName: null,
      name: "A. Chowdary",
      email: "admin@vetanam.in",
      role: "Founder & Approval Authority",
      department: "Executive",
      compensationCents: 25_000_000,
    },
    {
      clientName: null,
      name: "Priya Nair",
      email: "priya.nair@vetanam.in",
      role: "Senior Software Engineer",
      department: "Engineering",
      compensationCents: 12_500_000,
    },
    {
      clientName: null,
      name: "Siddharth Kulkarni",
      email: "siddharth.k@vetanam.in",
      role: "Payroll Operations Lead",
      department: "Finance",
      compensationCents: 9_500_000,
    },
    // Representative client employees (1 per client; Rajeshwari is <= ₹21k to verify ESI formula)
    {
      clientName: "Deccan Logistics Pvt Ltd",
      name: "Rajeshwari Rao",
      email: "rajeshwari@deccanlogistics.in",
      role: "Dispatch Coordinator",
      department: "Operations",
      compensationCents: 1_950_000,
    },
    {
      clientName: "Narmada Health Systems",
      name: "Dr. Arjun Patel",
      email: "arjun@narmadahealth.in",
      role: "Clinical Coordinator",
      department: "Medical",
      compensationCents: 11_000_000,
    },
    {
      clientName: "Kaveri Cloud Labs",
      name: "Aditya Iyer",
      email: "aditya@kavericloud.in",
      role: "Backend Engineer",
      department: "Engineering",
      compensationCents: 11_500_000,
    },
  ];

  const byEmail = new Map<string, typeof schema.workers.$inferSelect>();
  for (const def of defs) {
    const [existing] = await db
      .select()
      .from(schema.workers)
      .where(eq(schema.workers.email, def.email))
      .limit(1);

    if (existing) {
      byEmail.set(def.email, existing);
      continue;
    }

    const clientId = def.clientName
      ? (clientsByName.get(def.clientName)?.id ?? null)
      : null;

    const [created] = await db
      .insert(schema.workers)
      .values({
        organizationId,
        clientId,
        name: def.name,
        email: def.email,
        role: def.role,
        department: def.department,
        type: "human",
        status: "active",
        autonomyLevel: "autonomous",
        compensationCents: def.compensationCents,
      })
      .returning();
    byEmail.set(def.email, created);
  }
  return byEmail;
}

async function syncClientEmployeeCounts(
  db: Db,
  clientsByName: Map<string, typeof schema.clients.$inferSelect>,
  workersByEmail: Map<string, typeof schema.workers.$inferSelect>
) {
  const countsByClientId = new Map<string, number>();
  for (const worker of workersByEmail.values()) {
    if (!worker.clientId) continue;
    countsByClientId.set(
      worker.clientId,
      (countsByClientId.get(worker.clientId) ?? 0) + 1
    );
  }

  for (const client of clientsByName.values()) {
    const computed = countsByClientId.get(client.id) ?? 0;
    if (client.employeeCount !== computed) {
      await db
        .update(schema.clients)
        .set({ employeeCount: computed, updatedAt: new Date() })
        .where(eq(schema.clients.id, client.id));
    }
  }
}

async function seedAgentBlueprints(db: Db, organizationId: string) {
  await db
    .insert(schema.agentBlueprints)
    .values({
      id: "agt-calc-01",
      organizationId,
      name: "LedgerCore Agent",
      role: "Payroll Calculation Specialist",
      department: "Payroll Ops",
      description:
        "Computes gross-to-net pay from statutory rules and generates balanced double-entry journal entries.",
      autonomyLevel: "semi_autonomous",
      requiresHumanApprovalFor: ["finalize_payroll_run", "release_payouts"],
      model: "gemini-2.5-pro",
    })
    .onConflictDoNothing();
}

async function seedDevAppUsers(
  db: Db,
  organizationId: string,
  workersByEmail: Map<string, typeof schema.workers.$inferSelect>
) {
  const devPassword = process.env.DEV_SEED_PASSWORD;
  if (!devPassword) {
    console.log("[6/12] core.app_users skipped (set DEV_SEED_PASSWORD to seed dev logins)");
    return;
  }

  const passwordHash = hashPassword(devPassword);
  const targets = [
    { email: "admin@vetanam.in", appRole: "admin", title: "Founder & Approval Authority" },
    { email: "priya.nair@vetanam.in", appRole: "user", title: "Senior Software Engineer" },
  ];

  for (const target of targets) {
    const worker = workersByEmail.get(target.email);
    if (!worker) continue;
    await db
      .insert(schema.appUsers)
      .values({
        organizationId,
        name: worker.name,
        email: target.email,
        company: ORG_NAME,
        role: target.appRole,
        department: worker.department,
        title: target.title,
        passwordHash,
        workerId: worker.id,
      })
      .onConflictDoNothing();
  }
  console.log("[6/12] core.app_users ready (dev password from env)");
}

async function seedPrimaryEmployeeRecords(
  db: Db,
  worker: typeof schema.workers.$inferSelect,
  rules: StatutoryRuleSet
) {
  const esiCheck = worker.compensationCents <= rules.esiWageCeilingCents;

  await db
    .insert(schema.employeeProfiles)
    .values({
      workerId: worker.id,
      employeeCode: "VTN-0002",
      designation: worker.role,
      employmentType: "permanent",
      workLocation: "Bengaluru · Hybrid",
      managerName: "A. Chowdary",
      managerRole: "Founder & Approval Authority",
      dateOfJoining: "2024-06-03",
      confirmationDate: "2024-12-03",
      taxRegime: "new",
      esiApplicable: esiCheck,
      bankName: "HDFC Bank",
      bankAccountMask: "XXXX XXXX 4821",
      bankIfsc: "HDFC0000240",
      bankVerified: true,
      noticePeriodDays: 60,
      earnedLeaveBalanceDays: 14,
      sickLeaveBalanceDays: 7,
      casualLeaveBalanceDays: 5,
    })
    .onConflictDoNothing();

  const existingFamily = await db
    .select()
    .from(schema.familyMembers)
    .where(eq(schema.familyMembers.workerId, worker.id));

  let familyRows = existingFamily;
  if (existingFamily.length === 0) {
    familyRows = await db
      .insert(schema.familyMembers)
      .values([
        {
          workerId: worker.id,
          name: "Meera Nair",
          relationship: "Mother",
          isDependent: true,
          coveredUnderHealthInsurance: true,
        },
        {
          workerId: worker.id,
          name: "Raghav Nair",
          relationship: "Father",
          isDependent: true,
          coveredUnderHealthInsurance: true,
        },
      ])
      .returning();
  }

  // Derive coveredMemberCount from actual family_members rows (self + covered dependents)
  const coveredCount =
    1 + familyRows.filter((f) => f.coveredUnderHealthInsurance).length;

  const existingPolicies = await db
    .select()
    .from(schema.insurancePolicies)
    .where(eq(schema.insurancePolicies.workerId, worker.id));

  if (existingPolicies.length === 0) {
    await db.insert(schema.insurancePolicies).values({
      workerId: worker.id,
      type: "Group Medical Cover (GMC)",
      insurer: "Star Health Insurance",
      policyNumber: "GMC-VTN-2026-002",
      sumInsuredCents: 50_000_000,
      employeePremiumCents: 0,
      employerPremiumCents: 50_000,
      validFrom: "2026-04-01",
      validTo: "2027-03-31",
      coveredMemberCount: coveredCount,
      status: "active",
    });
  }

  const existingNominees = await db
    .select()
    .from(schema.nominees)
    .where(eq(schema.nominees.workerId, worker.id));

  if (existingNominees.length === 0) {
    await db.insert(schema.nominees).values({
      workerId: worker.id,
      scheme: "EPF",
      nomineeName: "Meera Nair",
      relationship: "Mother",
      sharePercent: 100,
      isMinor: false,
      kycStatus: "verified",
    });
  }

  const existingRevisions = await db
    .select()
    .from(schema.salaryRevisions)
    .where(eq(schema.salaryRevisions.workerId, worker.id));

  if (existingRevisions.length === 0) {
    await db.insert(schema.salaryRevisions).values({
      workerId: worker.id,
      effectiveDate: "2026-04-01",
      label: "FY 2026-27 Annual Appraisal",
      previousMonthlyGrossCents: 11_000_000,
      newMonthlyGrossCents: worker.compensationCents,
      note: "Synced with active worker compensation.",
    });
  }

  const existingMilestones = await db
    .select()
    .from(schema.lifecycleMilestones)
    .where(eq(schema.lifecycleMilestones.workerId, worker.id));

  if (existingMilestones.length === 0) {
    await db.insert(schema.lifecycleMilestones).values([
      {
        workerId: worker.id,
        title: "Joined VETANAM",
        dateLabel: "Jun 2024",
        description: "Onboarded as Senior Software Engineer.",
        status: "completed",
        sortOrder: 1,
      },
      {
        workerId: worker.id,
        title: "Probation Confirmed",
        dateLabel: "Dec 2024",
        description: "Permanent full-time status confirmed.",
        status: "completed",
        sortOrder: 2,
      },
    ]);
  }

  const existingOnboarding = await db
    .select()
    .from(schema.onboardingItems)
    .where(eq(schema.onboardingItems.workerId, worker.id));

  if (existingOnboarding.length === 0) {
    await db.insert(schema.onboardingItems).values([
      {
        workerId: worker.id,
        label: "PAN & Aadhaar eKYC",
        category: "Compliance",
        verifiedDate: "2024-06-03",
        status: "verified",
        sortOrder: 1,
      },
      {
        workerId: worker.id,
        label: "Bank Account Penny Drop",
        category: "Payroll",
        verifiedDate: "2024-06-04",
        status: "verified",
        sortOrder: 2,
      },
    ]);
  }

  const existingDocs = await db
    .select()
    .from(schema.employeeDocuments)
    .where(eq(schema.employeeDocuments.workerId, worker.id));

  if (existingDocs.length === 0) {
    await db.insert(schema.employeeDocuments).values({
      workerId: worker.id,
      title: "Appointment Letter",
      category: "Employment",
      referenceNo: "VTN-APP-2024-002",
      issuedDate: "2024-06-03",
      status: "issued",
    });
  }

  const existingAssets = await db
    .select()
    .from(schema.workerAssets)
    .where(eq(schema.workerAssets.workerId, worker.id));

  if (existingAssets.length === 0) {
    await db.insert(schema.workerAssets).values({
      workerId: worker.id,
      item: "Laptop",
      brandModel: "MacBook Pro 14 (M4)",
      serialMask: "XXXX-9K2P",
      assignedDate: "2024-06-03",
      condition: "good",
    });
  }

  const existingTds = await db
    .select()
    .from(schema.tdsQuarterFilings)
    .where(
      and(
        eq(schema.tdsQuarterFilings.workerId, worker.id),
        eq(schema.tdsQuarterFilings.fyKey, ACTIVE_FY_KEY)
      )
    );

  if (existingTds.length === 0) {
    await db.insert(schema.tdsQuarterFilings).values([
      {
        workerId: worker.id,
        fyKey: ACTIVE_FY_KEY,
        quarter: "Q1",
        periodRange: "Apr – Jun 2026",
        receiptNumber: "24Q-FY2627-Q1-01",
        status: "filed",
      },
      {
        workerId: worker.id,
        fyKey: ACTIVE_FY_KEY,
        quarter: "Q2",
        periodRange: "Jul – Sep 2026",
        receiptNumber: "24Q-FY2627-Q2-01",
        status: "filed",
      },
      {
        workerId: worker.id,
        fyKey: ACTIVE_FY_KEY,
        quarter: "Q3",
        periodRange: "Oct – Dec 2026",
        receiptNumber: null,
        status: "pending",
      },
    ]);
  }
  // employee.team_links intentionally omitted: derive manager/self/peers from core.workers at read time.
}

async function seedTaxOrgSchedule(db: Db, organizationId: string) {
  const existingDeadlines = await db
    .select()
    .from(schema.statutoryDeadlines)
    .where(eq(schema.statutoryDeadlines.organizationId, organizationId));

  if (existingDeadlines.length === 0) {
    await db.insert(schema.statutoryDeadlines).values([
      {
        organizationId,
        title: "TDS Monthly Deposit",
        code: "ITD-281",
        dueDate: new Date("2027-01-07T00:00:00Z"),
        owner: "Finance Team",
        status: "due_soon",
      },
      {
        organizationId,
        title: "EPF & EPS Challan Filing",
        code: "ECR-12%",
        dueDate: new Date("2027-01-15T00:00:00Z"),
        owner: "Payroll Ops",
        status: "ready",
      },
      {
        organizationId,
        title: "ESI Contribution Return",
        code: "ESIC-M",
        dueDate: new Date("2027-01-15T00:00:00Z"),
        owner: "Payroll Ops",
        status: "ready",
      },
    ]);
  }

  const existingCal = await db
    .select()
    .from(schema.taxCalendarEntries)
    .where(
      and(
        eq(schema.taxCalendarEntries.organizationId, organizationId),
        eq(schema.taxCalendarEntries.fyKey, ACTIVE_FY_KEY)
      )
    );

  if (existingCal.length === 0) {
    await db.insert(schema.taxCalendarEntries).values([
      {
        organizationId,
        fyKey: ACTIVE_FY_KEY,
        dateLabel: "Apr 1, 2026 – Mar 31, 2027",
        label: "Financial Year (FY 2026-27)",
        status: "Active",
        sortOrder: 1,
      },
      {
        organizationId,
        fyKey: ACTIVE_FY_KEY,
        dateLabel: "Jun 15, 2027",
        label: "Form 16 Issuance Deadline",
        status: "Estimate",
        sortOrder: 2,
      },
      {
        organizationId,
        fyKey: ACTIVE_FY_KEY,
        dateLabel: "Jul 31, 2027",
        label: "ITR Filing Window (Non-Audit Salaried)",
        status: "Estimate",
        sortOrder: 3,
      },
    ]);
  }
}

async function seedHrWorkflows(
  db: Db,
  organizationId: string,
  workersByEmail: Map<string, typeof schema.workers.$inferSelect>
) {
  const existingReqs = await db
    .select()
    .from(schema.jobRequisitions)
    .where(eq(schema.jobRequisitions.organizationId, organizationId));

  let reqRows = existingReqs;
  if (existingReqs.length === 0) {
    reqRows = await db
      .insert(schema.jobRequisitions)
      .values([
        {
          organizationId,
          title: "Payroll Compliance Specialist",
          department: "Compliance",
          location: "Bengaluru · Hybrid",
          employmentType: "Full-Time",
          priority: "high",
          openings: 1,
          applicants: 1,
          hiringManager: "A. Chowdary",
          status: "open",
        },
        {
          organizationId,
          title: "Senior Platform Engineer",
          department: "Engineering",
          location: "Hyderabad · Remote",
          employmentType: "Full-Time",
          priority: "high",
          openings: 1,
          applicants: 1,
          hiringManager: "Priya Nair",
          status: "open",
        },
      ])
      .returning();
  }

  const reqByTitle = new Map(reqRows.map((r) => [r.title, r.id]));
  const existingCandidates = await db
    .select()
    .from(schema.candidates)
    .where(eq(schema.candidates.organizationId, organizationId));

  if (existingCandidates.length === 0) {
    await db.insert(schema.candidates).values([
      {
        organizationId,
        requisitionId: reqByTitle.get("Payroll Compliance Specialist") ?? null,
        name: "Rohan Deshmukh",
        roleTitle: "Payroll Compliance Specialist",
        department: "Compliance",
        experienceYears: 6,
        expectedCtcAnnualCents: 180_000_000,
        stage: "offer",
        source: "Referral",
      },
      {
        organizationId,
        requisitionId: reqByTitle.get("Senior Platform Engineer") ?? null,
        name: "Ananya Iyer",
        roleTitle: "Senior Platform Engineer",
        department: "Engineering",
        experienceYears: 7,
        expectedCtcAnnualCents: 320_000_000,
        stage: "interview",
        source: "LinkedIn",
      },
    ]);
  }

  const priya = workersByEmail.get("priya.nair@vetanam.in");
  const existingLeaves = await db
    .select()
    .from(schema.leaveRequests)
    .where(eq(schema.leaveRequests.organizationId, organizationId));

  if (existingLeaves.length === 0 && priya) {
    await db.insert(schema.leaveRequests).values({
      organizationId,
      workerId: priya.id,
      workerName: priya.name,
      department: priya.department,
      leaveType: "Earned Leave",
      dateRange: "Jan 18 – Jan 20, 2027",
      days: 3,
      reason: "Family function",
      status: "pending",
    });
  }
}

async function seedFinanceRecords(
  db: Db,
  organizationId: string,
  clientsByName: Map<string, typeof schema.clients.$inferSelect>
) {
  const existingInv = await db
    .select()
    .from(schema.companyInvestments)
    .where(eq(schema.companyInvestments.organizationId, organizationId));

  if (existingInv.length === 0) {
    await db.insert(schema.companyInvestments).values({
      organizationId,
      title: "Seed Working Capital",
      category: "working_capital",
      investorName: "Founder Equity",
      amountCents: 500_000_000,
      investedDate: new Date("2026-04-01T00:00:00Z"),
    });
  }

  const existingAssets = await db
    .select()
    .from(schema.companyAssets)
    .where(eq(schema.companyAssets.organizationId, organizationId));

  if (existingAssets.length === 0) {
    await db.insert(schema.companyAssets).values({
      organizationId,
      name: "Engineering Laptop Pool",
      assetClass: "computer",
      category: "IT Hardware",
      location: "Bengaluru",
      purchaseDate: new Date("2026-05-01T00:00:00Z"),
      purchaseValueCents: 54_000_000,
      currentValueCents: 48_000_000,
      status: "active",
    });
  }

  const existingEntries = await db
    .select()
    .from(schema.financeEntries)
    .where(eq(schema.financeEntries.organizationId, organizationId));

  const deccan = clientsByName.get("Deccan Logistics Pvt Ltd");
  if (existingEntries.length === 0 && deccan) {
    await db.insert(schema.financeEntries).values({
      organizationId,
      scope: "payroll",
      entryType: "pending_receivable",
      partyName: deccan.name,
      clientId: deccan.id,
      amountCents: deccan.monthlyRetainerCents,
      entryDate: new Date("2027-01-01T00:00:00Z"),
      description: "January 2027 retainer receivable",
      status: "open",
    });
  }
}

async function seedPayrollFromRules(
  db: Db,
  organizationId: string,
  workersByEmail: Map<string, typeof schema.workers.$inferSelect>,
  rules: StatutoryRuleSet
): Promise<{ janRunId: string | null; pendingApprovalId: string | null }> {
  const existingRuns = await db
    .select()
    .from(schema.payrollRuns)
    .where(eq(schema.payrollRuns.organizationId, organizationId));

  if (existingRuns.length > 0) {
    const janRun = existingRuns.find((r) => r.periodLabel === "January 2027") ?? null;
    const [pending] = janRun
      ? await db
          .select()
          .from(schema.agentApprovals)
          .where(eq(schema.agentApprovals.payrollRunId, janRun.id))
          .limit(1)
      : [];
    return {
      janRunId: janRun?.id ?? null,
      pendingApprovalId: pending?.id ?? null,
    };
  }

  const workers = [...workersByEmail.values()];
  const admin = workersByEmail.get("admin@vetanam.in") ?? workers[0];
  const finance = workersByEmail.get("siddharth.k@vetanam.in") ?? workers[0];

  // Compute each worker's monthly statutory & TDS breakdown from DB rules (zero hardcoding).
  const breakdowns = new Map(
    workers.map((w) => [w.id, calculateMonthlyPayrollBreakdown(w.compensationCents, rules)])
  );

  const runDefs = [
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

  let janRunId: string | null = null;
  let pendingApprovalId: string | null = null;

  for (const def of runDefs) {
    const calc = calculatePayrollRun({
      periodLabel: def.periodLabel,
      currency: "INR",
      lines: workers.map((w) => {
        const b = breakdowns.get(w.id)!;
        return {
          workerId: w.id,
          workerName: w.name,
          workerType: w.type,
          grossCents: w.compensationCents,
          taxRateBps: b.effectiveTdsRateBps,
          deductionsCents: b.statutoryDeductionsExTdsCents,
        };
      }),
    });

    if (!calc.isBalanced) {
      throw new Error(`Unbalanced ledger computed for ${def.periodLabel}.`);
    }

    const [run] = await db
      .insert(schema.payrollRuns)
      .values({
        organizationId,
        periodLabel: def.periodLabel,
        periodStart: def.periodStart,
        periodEnd: def.periodEnd,
        payDate: def.payDate,
        status: def.status,
        grossTotalCents: calc.grossTotalCents,
        taxTotalCents: calc.taxTotalCents + calc.deductionsTotalCents,
        netTotalCents: calc.netTotalCents,
        preparedByAgentId: finance.id,
        approvedByUserId: def.status === "paid" ? admin.id : null,
      })
      .returning();

    await db.insert(schema.payslips).values(
      calc.payslips.map((slip) => {
        const b = breakdowns.get(slip.workerId)!;
        return {
          payrollRunId: run.id,
          workerId: slip.workerId,
          grossCents: slip.grossCents,
          taxWithheldCents: slip.taxWithheldCents,
          deductionsCents: slip.deductionsCents,
          netCents: slip.netCents,
          breakdown: {
            basicCents: b.basicCents,
            hraCents: b.hraCents,
            specialAllowanceCents: b.specialAllowanceCents,
            epfEmployeeCents: b.epf.employeeEpfCents,
            esiEmployeeCents: b.esi.employeeEsiCents,
            professionalTaxCents: b.professionalTaxCents,
            tdsCents: slip.taxWithheldCents,
          },
        };
      })
    );

    await db.insert(schema.ledgerEntries).values(
      calc.ledgerEntries.map((entry) => ({
        organizationId,
        payrollRunId: run.id,
        accountCode: entry.accountCode,
        accountName:
          entry.accountCode === "2200"
            ? "TDS Withholding Payable"
            : entry.accountCode === "2300"
              ? "EPF, ESI & PT Statutory Payable"
              : entry.accountName,
        entryType: entry.entryType,
        amountCents: entry.amountCents,
        currency: "INR",
        memo: entry.memo,
      }))
    );

    if (def.periodLabel === "January 2027") {
      janRunId = run.id;
      const [approval] = await db
        .insert(schema.agentApprovals)
        .values({
          organizationId,
          agentId: finance.id,
          payrollRunId: run.id,
          action: "finalize_payroll_run",
          summary: `January 2027 payroll computed from FY ${ACTIVE_FY_KEY} DB statutory rules with balanced double-entry ledger. Awaiting admin approval.`,
          amountCents: calc.grossTotalCents,
          riskLevel: "high",
          status: "pending",
        })
        .returning();
      pendingApprovalId = approval.id;
    }
  }

  return { janRunId, pendingApprovalId };
}

async function seedAuditLogs(
  db: Db,
  organizationId: string,
  workersByEmail: Map<string, typeof schema.workers.$inferSelect>,
  janRunId: string | null,
  pendingApprovalId: string | null
) {
  const existing = await db
    .select()
    .from(schema.auditLogs)
    .where(eq(schema.auditLogs.organizationId, organizationId));

  if (existing.length > 0) return;

  const finance = workersByEmail.get("siddharth.k@vetanam.in");
  if (!finance) return;

  await db.insert(schema.auditLogs).values({
    organizationId,
    actorId: finance.id,
    actorName: finance.name,
    actorType: "human",
    action: "prepare_payroll_run",
    resource: `payroll_run:${janRunId ?? "January 2027"}`,
    outcome: "flagged",
    metadata: pendingApprovalId ? { approvalId: pendingApprovalId } : null,
  });
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
