import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  __resetHrPermissionGrantsForTests,
  deleteHrPermissionGrant,
  getDefaultHrPermissions,
  getHrPermissionsForEmail,
  getHrSidebarTabsForEmail,
  hasHrPermission,
  listHrPermissionGrants,
  upsertHrPermissionGrant,
} from "../src/server/auth/hr-permissions";

describe("HR Portal Permissions (email-based, read-only default)", () => {
  beforeEach(() => {
    __resetHrPermissionGrantsForTests();
  });

  it("defaults every HR email to read-only across all modules", () => {
    const email = "newhr@vetanam.in";
    const perms = getHrPermissionsForEmail(email, "hr");
    assert.deepEqual(perms, getDefaultHrPermissions());

    for (const mod of ["employees", "assets", "leaves"] as const) {
      assert.equal(hasHrPermission(email, "hr", mod, "read"), true);
      assert.equal(hasHrPermission(email, "hr", mod, "write"), false);
      assert.equal(hasHrPermission(email, "hr", mod, "edit"), false);
      assert.equal(hasHrPermission(email, "hr", mod, "delete"), false);
    }
  });

  it("always grants admin full access and denies standard users", () => {
    assert.equal(hasHrPermission("admin@vetanam.in", "admin", "employees", "delete"), true);
    assert.equal(hasHrPermission("user@vetanam.in", "user", "employees", "read"), false);
  });

  it("grants, normalizes email, updates, and revokes per-module permissions", () => {
    const grant = upsertHrPermissionGrant(
      "  HR.Lead@Vetanam.IN ",
      {
        employees: { read: false, write: true, edit: false, delete: false }, // write auto-enables read
        assets: { read: true, write: false, edit: true, delete: false },
        leaves: { read: true, write: false, edit: false, delete: false },
      },
      "Admin@Vetanam.IN",
      ["employees", "assets"]
    );

    assert.equal(grant.email, "hr.lead@vetanam.in");
    assert.deepEqual(getHrSidebarTabsForEmail("hr.lead@vetanam.in", "hr"), [
      "overview",
      "assets",
      "employees",
    ]);
    assert.equal(grant.permissions.employees.read, true);
    assert.equal(hasHrPermission("hr.lead@vetanam.in", "hr", "employees", "write"), true);
    assert.equal(hasHrPermission("hr.lead@vetanam.in", "hr", "employees", "edit"), false);
    assert.equal(hasHrPermission("hr.lead@vetanam.in", "hr", "employees", "delete"), false);
    assert.equal(hasHrPermission("hr.lead@vetanam.in", "hr", "assets", "edit"), true);
    assert.equal(listHrPermissionGrants().length, 1);

    assert.equal(deleteHrPermissionGrant("HR.LEAD@vetanam.in"), true);
    assert.equal(hasHrPermission("hr.lead@vetanam.in", "hr", "employees", "write"), false);
    assert.equal(hasHrPermission("hr.lead@vetanam.in", "hr", "employees", "read"), true);
  });
});
