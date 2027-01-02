import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import {
  authenticateUser,
  registerUser,
  upsertOAuthUser,
} from "../src/server/auth/user-store";

const TEST_ADMIN_PASS = "Test#Admin9!Pass";
const TEST_EMP_PASS = "Test#Emp9!Pass22";

describe("Backend User Store & Role Separation", () => {
  const prevEnv = {
    NODE_ENV: process.env.NODE_ENV,
    DEV_SEED_ADMIN_PASSWORD: process.env.DEV_SEED_ADMIN_PASSWORD,
    DEV_SEED_EMPLOYEE_PASSWORD: process.env.DEV_SEED_EMPLOYEE_PASSWORD,
  };

  before(() => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    process.env.DEV_SEED_ADMIN_PASSWORD = TEST_ADMIN_PASS;
    process.env.DEV_SEED_EMPLOYEE_PASSWORD = TEST_EMP_PASS;
    const g = globalThis as unknown as {
      __agentPayrollUsers?: unknown;
      __agentPayrollUsersVersion?: unknown;
    };
    g.__agentPayrollUsers = undefined;
    g.__agentPayrollUsersVersion = undefined;
  });

  after(() => {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv.NODE_ENV;
    process.env.DEV_SEED_ADMIN_PASSWORD = prevEnv.DEV_SEED_ADMIN_PASSWORD;
    process.env.DEV_SEED_EMPLOYEE_PASSWORD = prevEnv.DEV_SEED_EMPLOYEE_PASSWORD;
  });

  it("authenticates seeded admin & user strictly by matching role", () => {
    const adminOk = authenticateUser(
      "admin@agentpayroll.com",
      TEST_ADMIN_PASS,
      "admin"
    );
    assert.equal(adminOk.ok, true);

    const adminWrongPortal = authenticateUser(
      "admin@agentpayroll.com",
      TEST_ADMIN_PASS,
      "user"
    );
    assert.equal(adminWrongPortal.ok, false);
    if (!adminWrongPortal.ok) assert.equal(adminWrongPortal.status, 403);

    const userOk = authenticateUser(
      "employee@agentpayroll.com",
      TEST_EMP_PASS,
      "user"
    );
    assert.equal(userOk.ok, true);

    const badPass = authenticateUser(
      "employee@agentpayroll.com",
      "Wrong@123",
      "user"
    );
    assert.equal(badPass.ok, false);
    if (!badPass.ok) assert.equal(badPass.status, 401);
  });

  it("registers new user and prevents duplicate email", () => {
    const email = `qa-${Date.now()}@vetanam.in`;

    const created = registerUser({
      name: "QA Tester",
      email,
      password: "Strong@Password1",
      department: "Engineering",
      role: "user",
    });
    assert.equal(created.ok, true);

    const duplicateEmail = registerUser({
      name: "QA Tester 2",
      email,
      password: "Strong@Password1",
      role: "user",
    });
    assert.equal(duplicateEmail.ok, false);
    if (!duplicateEmail.ok) assert.equal(duplicateEmail.status, 409);
  });

  it("blocks admin self-registration and OAuth cross-role privilege escalation", () => {
    const adminSignup = registerUser({
      name: "Fake Admin",
      email: `fake-admin-${Date.now()}@vetanam.in`,
      password: "Strong@Password1",
      role: "admin",
    });
    assert.equal(adminSignup.ok, false);
    if (!adminSignup.ok) assert.equal(adminSignup.status, 403);

    const newOAuthAdmin = upsertOAuthUser({
      email: `oauth-admin-${Date.now()}@vetanam.in`,
      name: "OAuth Attacker",
      requestedRole: "admin",
    });
    assert.equal(newOAuthAdmin.ok, false);
    if (!newOAuthAdmin.ok) assert.equal(newOAuthAdmin.status, 403);

    const escalated = upsertOAuthUser({
      email: "employee@agentpayroll.com",
      name: "Priya Nair",
      requestedRole: "admin",
    });
    assert.equal(escalated.ok, false);
    if (!escalated.ok) assert.equal(escalated.status, 403);
  });

  it("blocks HR self-registration and OAuth escalation to HR role", () => {
    const hrSignup = registerUser({
      name: "Fake HR",
      email: `fake-hr-${Date.now()}@vetanam.in`,
      password: "Strong@Password1",
      role: "hr",
    });
    assert.equal(hrSignup.ok, false);
    if (!hrSignup.ok) assert.equal(hrSignup.status, 403);

    const newOAuthHr = upsertOAuthUser({
      email: `oauth-hr-${Date.now()}@vetanam.in`,
      name: "OAuth HR Attacker",
      requestedRole: "hr",
    });
    assert.equal(newOAuthHr.ok, false);
    if (!newOAuthHr.ok) assert.equal(newOAuthHr.status, 403);
  });
});
