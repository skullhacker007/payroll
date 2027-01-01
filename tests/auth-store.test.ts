import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  authenticateUser,
  registerUser,
  upsertOAuthUser,
} from "../src/server/auth/user-store";

describe("Backend User Store & Role Separation", () => {
  it("authenticates seeded admin & user strictly by matching role", () => {
    const adminOk = authenticateUser(
      "admin@agentpayroll.com",
      "K4$wZ8!nM2@xP9",
      "admin"
    );
    assert.equal(adminOk.ok, true);

    const adminWrongPortal = authenticateUser(
      "admin@agentpayroll.com",
      "K4$wZ8!nM2@xP9",
      "user"
    );
    assert.equal(adminWrongPortal.ok, false);
    if (!adminWrongPortal.ok) assert.equal(adminWrongPortal.status, 403);

    const userOk = authenticateUser(
      "employee@agentpayroll.com",
      "Vtn#R7kQ9!pL2m",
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
});
