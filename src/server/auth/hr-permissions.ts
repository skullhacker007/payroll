import type { UserRole } from "@/lib/validators/auth";
import type { HrTabId } from "@/types/domain";

export const ALL_HR_SIDEBAR_TABS: readonly HrTabId[] = [
  "overview",
  "assets",
  "employees",
  "payroll",
  "tax",
  "benefits",
  "leaves",
  "lifecycle",
  "profile",
] as const;

export const HR_PERMISSION_MODULES = ["employees", "assets", "leaves"] as const;
export type HrPermissionModule = (typeof HR_PERMISSION_MODULES)[number];

export const HR_PERMISSION_ACTIONS = ["read", "write", "edit", "delete"] as const;
export type HrPermissionAction = (typeof HR_PERMISSION_ACTIONS)[number];

export interface ModulePermissionSet {
  read: boolean;
  write: boolean;
  edit: boolean;
  delete: boolean;
}

export type HrPermissionsMap = Record<HrPermissionModule, ModulePermissionSet>;

export interface HrPermissionGrant {
  email: string;
  permissions: HrPermissionsMap;
  sidebarTabs: HrTabId[];
  updatedBy: string;
  updatedAt: string;
}

const globalForHrPerms = globalThis as unknown as {
  __hrPermissionGrants?: Map<string, HrPermissionGrant>;
};

function getGrantStore(): Map<string, HrPermissionGrant> {
  if (!globalForHrPerms.__hrPermissionGrants) {
    globalForHrPerms.__hrPermissionGrants = new Map<string, HrPermissionGrant>();
  }
  return globalForHrPerms.__hrPermissionGrants;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Default least-privilege policy for any HR email without explicit grants:
 * Read-only across HR portal modules (no add/write, edit, or delete).
 */
export function getDefaultHrPermissions(): HrPermissionsMap {
  return {
    employees: { read: true, write: false, edit: false, delete: false },
    assets: { read: true, write: false, edit: false, delete: false },
    leaves: { read: true, write: false, edit: false, delete: false },
  };
}

export function getFullHrPermissions(): HrPermissionsMap {
  return {
    employees: { read: true, write: true, edit: true, delete: true },
    assets: { read: true, write: true, edit: true, delete: true },
    leaves: { read: true, write: true, edit: true, delete: true },
  };
}

export function getHrPermissionsForEmail(
  email: string,
  role: UserRole
): HrPermissionsMap {
  if (role === "admin") return getFullHrPermissions();
  const grant = getGrantStore().get(normalizeEmail(email));
  return grant ? structuredClone(grant.permissions) : getDefaultHrPermissions();
}

export function hasHrPermission(
  email: string,
  role: UserRole,
  module: HrPermissionModule,
  action: HrPermissionAction
): boolean {
  if (role === "admin") return true;
  if (role !== "hr") return false;
  const perms = getHrPermissionsForEmail(email, role);
  // Write/edit/delete require read access as a baseline.
  if (action !== "read" && !perms[module].read) return false;
  return perms[module][action];
}

export function listHrPermissionGrants(): HrPermissionGrant[] {
  return Array.from(getGrantStore().values())
    .map((grant) => structuredClone(grant))
    .sort((a, b) => a.email.localeCompare(b.email));
}

export function getDefaultHrSidebarTabs(): HrTabId[] {
  return [...ALL_HR_SIDEBAR_TABS];
}

export function getHrSidebarTabsForEmail(
  email: string,
  role: UserRole
): HrTabId[] {
  if (role === "admin") return [...ALL_HR_SIDEBAR_TABS];
  const grant = getGrantStore().get(normalizeEmail(email));
  return grant ? [...grant.sidebarTabs] : getDefaultHrSidebarTabs();
}

function normalizeSidebarTabs(tabs?: readonly HrTabId[]): HrTabId[] {
  if (!tabs || tabs.length === 0) return ["overview"];
  const allowed = new Set<HrTabId>(["overview"]);
  for (const tab of tabs) {
    if (ALL_HR_SIDEBAR_TABS.includes(tab)) allowed.add(tab);
  }
  return ALL_HR_SIDEBAR_TABS.filter((tab) => allowed.has(tab));
}

export function upsertHrPermissionGrant(
  rawEmail: string,
  permissions: HrPermissionsMap,
  updatedBy: string,
  sidebarTabs?: readonly HrTabId[]
): HrPermissionGrant {
  const email = normalizeEmail(rawEmail);
  const sanitized: HrPermissionsMap = {
    employees: normalizeModuleSet(permissions.employees),
    assets: normalizeModuleSet(permissions.assets),
    leaves: normalizeModuleSet(permissions.leaves),
  };
  const existing = getGrantStore().get(email);
  const grant: HrPermissionGrant = {
    email,
    permissions: sanitized,
    sidebarTabs: normalizeSidebarTabs(
      sidebarTabs ?? existing?.sidebarTabs ?? ALL_HR_SIDEBAR_TABS
    ),
    updatedBy: normalizeEmail(updatedBy),
    updatedAt: new Date().toISOString(),
  };
  getGrantStore().set(email, grant);
  return structuredClone(grant);
}

function normalizeModuleSet(set: ModulePermissionSet): ModulePermissionSet {
  const hasMutation = Boolean(set.write || set.edit || set.delete);
  return {
    read: Boolean(set.read || hasMutation),
    write: Boolean(set.write),
    edit: Boolean(set.edit),
    delete: Boolean(set.delete),
  };
}

export function deleteHrPermissionGrant(rawEmail: string): boolean {
  return getGrantStore().delete(normalizeEmail(rawEmail));
}

export function __resetHrPermissionGrantsForTests() {
  getGrantStore().clear();
}
