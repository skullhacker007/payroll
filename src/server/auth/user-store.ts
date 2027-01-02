import { randomBytes } from "node:crypto";
import { isPrivilegedRole, type UserRole } from "@/lib/validators/auth";
import { hashPassword, verifyPassword } from "./password";

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  company?: string;
  role: UserRole;
  department: string;
  title: string;
  passwordHash: string;
  createdAt: string;
}

export type PublicUser = Omit<StoredUser, "passwordHash">;

// Persist in globalThis so newly registered accounts survive dev hot reloads
// until a live PostgreSQL database is connected.
const SEED_VERSION = 3;
const globalForUsers = globalThis as unknown as {
  __agentPayrollUsers?: StoredUser[];
  __agentPayrollUsersVersion?: number;
};

/**
 * Development-only seed accounts. Passwords come from environment variables,
 * never from source. Production seeds nothing; accounts must come from the database.
 */
function createInitialUsers(): StoredUser[] {
  if (process.env.NODE_ENV !== "development") return [];

  const users: StoredUser[] = [];
  const adminPassword = process.env.DEV_SEED_ADMIN_PASSWORD;
  const hrPassword = process.env.DEV_SEED_HR_PASSWORD;
  const employeePassword = process.env.DEV_SEED_EMPLOYEE_PASSWORD;

  if (adminPassword) {
    users.push({
      id: "usr-admin-01",
      name: "A. Chowdary",
      email: "admin@agentpayroll.com",
      role: "admin",
      department: "Executive",
      title: "Founder & Approval Authority",
      passwordHash: hashPassword(adminPassword),
      createdAt: "2026-12-01T09:00:00Z",
    });
  }

  if (hrPassword) {
    users.push({
      id: "usr-hr-01",
      name: "Kavya Reddy",
      email: "hr@agentpayroll.com",
      role: "hr",
      department: "Human Resources",
      title: "HR & People Operations Lead",
      passwordHash: hashPassword(hrPassword),
      createdAt: "2026-12-03T09:30:00Z",
    });
  }

  if (employeePassword) {
    users.push({
      id: "usr-emp-01",
      name: "Priya Nair",
      email: "employee@agentpayroll.com",
      role: "user",
      department: "Engineering",
      title: "Senior Software Engineer",
      passwordHash: hashPassword(employeePassword),
      createdAt: "2026-12-05T10:30:00Z",
    });
  }

  return users;
}

function getUsers(): StoredUser[] {
  if (
    !globalForUsers.__agentPayrollUsers ||
    globalForUsers.__agentPayrollUsersVersion !== SEED_VERSION
  ) {
    globalForUsers.__agentPayrollUsers = createInitialUsers();
    globalForUsers.__agentPayrollUsersVersion = SEED_VERSION;
  }
  return globalForUsers.__agentPayrollUsers;
}

function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _ignored, ...rest } = user;
  void _ignored;
  return rest;
}

export function findUserByEmail(email: string): StoredUser | undefined {
  const normalized = email.trim().toLowerCase();
  return getUsers().find((u) => u.email.toLowerCase() === normalized);
}

export function findUserById(id: string): PublicUser | undefined {
  const user = getUsers().find((u) => u.id === id);
  return user ? toPublicUser(user) : undefined;
}

export function listUsersByRole(role: UserRole): PublicUser[] {
  return getUsers()
    .filter((u) => u.role === role)
    .map(toPublicUser)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function authenticateUser(
  email: string,
  password: string,
  expectedRole: UserRole
): { ok: true; user: PublicUser } | { ok: false; error: string; status: number } {
  const user = findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: "Invalid email or password", status: 401 };
  }

  if (user.role !== expectedRole) {
    // Do not leak whether an account exists under a privileged role.
    return {
      ok: false,
      error: "Invalid email or password",
      status: 403,
    };
  }

  return { ok: true, user: toPublicUser(user) };
}

export function registerUser(input: {
  name: string;
  email: string;
  company?: string;
  password: string;
  department?: string;
  role: UserRole;
}): { ok: true; user: PublicUser } | { ok: false; error: string; status: number } {
  if (isPrivilegedRole(input.role)) {
    return {
      ok: false,
      error: "Self-registration is not allowed for this role",
      status: 403,
    };
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  if (findUserByEmail(normalizedEmail)) {
    return {
      ok: false,
      error: "An account with this email already exists",
      status: 409,
    };
  }

  const newUser: StoredUser = {
    id: `usr-${input.role}-${Date.now()}`,
    name: input.name.trim(),
    email: normalizedEmail,
    company: input.company?.trim(),
    role: input.role,
    department: input.department?.trim() || input.company?.trim() || "General",
    title: "Employee",
    passwordHash: hashPassword(input.password),
    createdAt: new Date().toISOString(),
  };

  getUsers().push(newUser);
  return { ok: true, user: toPublicUser(newUser) };
}

/**
 * Find or provision a user authenticated via a verified OAuth 2.0 provider.
 * Never allows privilege escalation from an existing "user" account to "admin".
 */
export function upsertOAuthUser(input: {
  email: string;
  name: string;
  requestedRole: UserRole;
}): { ok: true; user: PublicUser } | { ok: false; error: string; status: number } {
  const normalized = input.email.trim().toLowerCase();
  const existing = findUserByEmail(normalized);

  if (existing) {
    if (existing.role !== input.requestedRole) {
      return {
        ok: false,
        error: "Unable to sign in with this account on this portal.",
        status: 403,
      };
    }
    return { ok: true, user: toPublicUser(existing) };
  }

  // OAuth self-signup is strictly limited to standard employee ("user") role.
  if (isPrivilegedRole(input.requestedRole)) {
    return {
      ok: false,
      error: "Privileged accounts cannot be provisioned via OAuth self-signup.",
      status: 403,
    };
  }

  const role: UserRole = "user";
  const newUser: StoredUser = {
    id: `usr-oauth-${Date.now()}`,
    name: input.name.trim().slice(0, 80) || normalized.split("@")[0],
    email: normalized,
    role,
    department: "General",
    title: "Employee",
    // Random unusable password hash so password login cannot guess it
    passwordHash: hashPassword(randomBytes(32).toString("hex")),
    createdAt: new Date().toISOString(),
  };

  getUsers().push(newUser);
  return { ok: true, user: toPublicUser(newUser) };
}

