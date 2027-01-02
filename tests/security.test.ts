import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import { registerAgentSchema } from "../src/lib/validators/agent";
import {
  getRoleHomePath,
  loginSchema,
  registerSchema,
} from "../src/lib/validators/auth";
import { calculatePayrollRequestSchema } from "../src/lib/validators/payroll";
import {
  extractBearerToken,
  revokeJwt,
  signJwt,
  verifyJwt,
} from "../src/server/auth/jwt";
import {
  decodeSignedOAuthState,
  encodeSignedOAuthState,
  generatePkcePair,
} from "../src/server/auth/oauth";
import {
  isValidAdminAccessKey,
  isValidAdminLoginSlug,
} from "../src/server/auth/admin-security";
import { hashPassword, verifyPassword } from "../src/server/auth/password";
import { isSameOriginRequest } from "../src/server/security/csrf";
import { checkRateLimit } from "../src/server/security/rate-limit";
import {
  safeRedirectPath,
  sanitizePlainText,
} from "../src/server/security/sanitize";

const TEST_ADMIN_SLUG = "test-admin-slug-2027";
const TEST_ADMIN_KEY = "test-admin-key-2027";
process.env.ADMIN_LOGIN_SLUG = TEST_ADMIN_SLUG;
process.env.ADMIN_ACCESS_KEY = TEST_ADMIN_KEY;

const SAMPLE_USER = {
  userId: "usr-test-1",
  email: "tester@vetanam.in",
  name: "Test User",
  role: "admin" as const,
  department: "Finance",
};

describe("Password Hashing (scrypt)", () => {
  it("hashes with random salt and verifies constant-time", () => {
    const hashA = hashPassword("StrongPass@2027");
    const hashB = hashPassword("StrongPass@2027");
    assert.notEqual(hashA, hashB);
    assert.equal(verifyPassword("StrongPass@2027", hashA), true);
    assert.equal(verifyPassword("WrongPass@2027", hashA), false);
    assert.equal(verifyPassword("anything", "malformed-hash"), false);
    assert.equal(verifyPassword("anything", "salt:zz"), false);
    assert.equal(verifyPassword("anything", "salt:"), false);
  });
});

describe("RFC 7519 HS256 JWT", () => {
  it("signs, verifies, and isolates access vs refresh tokens including HR role", () => {
    const access = signJwt(SAMPLE_USER, "access");
    const refresh = signJwt(SAMPLE_USER, "refresh");

    const verifiedAccess = verifyJwt(access, "access");
    assert.ok(verifiedAccess);
    assert.equal(verifiedAccess.sub, SAMPLE_USER.userId);
    assert.equal(verifiedAccess.role, "admin");

    const hrToken = signJwt({ ...SAMPLE_USER, role: "hr" }, "access");
    const verifiedHr = verifyJwt(hrToken, "access");
    assert.ok(verifiedHr);
    assert.equal(verifiedHr.role, "hr");

    assert.equal(getRoleHomePath("admin"), "/admin");
    assert.equal(getRoleHomePath("hr"), "/hr");
    assert.equal(getRoleHomePath("user"), "/user");

    assert.equal(verifyJwt(access, "refresh"), null);
    assert.equal(verifyJwt(refresh, "access"), null);
  });

  it("rejects alg:none, tampered payloads, and revoked JTIs", () => {
    const noneHeader = Buffer.from(
      JSON.stringify({ alg: "none", typ: "JWT" })
    ).toString("base64url");
    const payload = Buffer.from(
      JSON.stringify({ sub: "evil", role: "admin" })
    ).toString("base64url");
    assert.equal(verifyJwt(`${noneHeader}.${payload}.`, "access"), null);

    const token = signJwt(SAMPLE_USER, "access");
    const parts = token.split(".");
    const tampered = `${parts[0]}.${parts[1]}.invalid_signature`;
    assert.equal(verifyJwt(tampered, "access"), null);

    const claims = verifyJwt(token, "access");
    assert.ok(claims);
    revokeJwt(claims.jti, claims.exp);
    assert.equal(verifyJwt(token, "access"), null);
  });

  it("extracts Bearer tokens strictly", () => {
    const token = signJwt(SAMPLE_USER, "access");
    const req = new Request("http://localhost:3000/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(extractBearerToken(req), token);

    const badReq = new Request("http://localhost:3000/api/auth/me", {
      headers: { Authorization: "Basic abc123" },
    });
    assert.equal(extractBearerToken(badReq), null);
  });
});

describe("OAuth 2.0 PKCE & Signed State", () => {
  it("generates matching S256 PKCE code challenge", () => {
    const { codeVerifier, codeChallenge } = generatePkcePair();
    const expected = createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");
    assert.equal(codeChallenge, expected);
  });

  it("rejects tampered or expired OAuth state cookies", () => {
    const valid = encodeSignedOAuthState({
      state: "csrf-state-123",
      codeVerifier: "verifier-abc",
      role: "user",
      exp: Math.floor(Date.now() / 1000) + 300,
    });
    const decoded = decodeSignedOAuthState(valid);
    assert.ok(decoded);
    assert.equal(decoded.state, "csrf-state-123");

    assert.equal(decodeSignedOAuthState(`${valid}x`), null);

    const expired = encodeSignedOAuthState({
      state: "expired",
      codeVerifier: "v",
      role: "user",
      exp: Math.floor(Date.now() / 1000) - 10,
    });
    assert.equal(decodeSignedOAuthState(expired), null);
  });
});

describe("XSS, Open Redirect, CSRF & Rate Limit", () => {
  it("sanitizes control chars, null bytes, and angle brackets", () => {
    assert.equal(
      sanitizePlainText("  <script>alert(1)</script>\u0000  "),
      "scriptalert(1)/script"
    );
  });

  it("blocks open redirects and allows only known internal portals", () => {
    assert.equal(safeRedirectPath("/admin/runs"), "/admin/runs");
    assert.equal(safeRedirectPath("/hr"), "/hr");
    assert.equal(safeRedirectPath("/user"), "/user");
    assert.equal(safeRedirectPath("https://evil.com", "/"), "/");
    assert.equal(safeRedirectPath("//evil.com/phish", "/"), "/");
    assert.equal(safeRedirectPath("/\\evil.com", "/"), "/");
  });

  it("enforces same-origin CSRF checks on state-changing requests", () => {
    const sameOrigin = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        Host: "localhost:3000",
        Origin: "http://localhost:3000",
      },
    });
    assert.equal(isSameOriginRequest(sameOrigin), true);

    const crossOrigin = new Request("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: {
        Host: "localhost:3000",
        Origin: "https://attacker.example",
      },
    });
    assert.equal(isSameOriginRequest(crossOrigin), false);
  });

  it("rate limits excessive requests with Retry-After", () => {
    const key = `test-limit-${Date.now()}`;
    assert.equal(checkRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed, true);
    assert.equal(checkRateLimit({ key, limit: 2, windowMs: 60_000 }).allowed, true);
    const blocked = checkRateLimit({ key, limit: 2, windowMs: 60_000 });
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);
  });
  it("validates secret admin slug and passkey in constant time", () => {
    assert.equal(isValidAdminLoginSlug(TEST_ADMIN_SLUG), true);
    assert.equal(isValidAdminLoginSlug("admin"), false);
    assert.equal(isValidAdminLoginSlug(""), false);

    assert.equal(isValidAdminAccessKey(TEST_ADMIN_KEY), true);
    assert.equal(isValidAdminAccessKey("wrong-passkey"), false);
    assert.equal(isValidAdminAccessKey(undefined), false);
  });

  it("fails closed in production when JWT or admin secrets are unset", () => {
    const env = process.env as Record<string, string | undefined>;
    const prevNodeEnv = env.NODE_ENV;
    const prevJwt = env.JWT_SECRET;
    const prevAuth = env.AUTH_SECRET;
    const prevSlug = env.ADMIN_LOGIN_SLUG;
    const prevKey = env.ADMIN_ACCESS_KEY;

    try {
      env.NODE_ENV = "production";
      delete env.JWT_SECRET;
      delete env.AUTH_SECRET;
      delete env.ADMIN_LOGIN_SLUG;
      delete env.ADMIN_ACCESS_KEY;

      assert.throws(() => signJwt(SAMPLE_USER, "access"), /Missing required JWT_SECRET/);
      assert.equal(isValidAdminLoginSlug(TEST_ADMIN_SLUG), false);
      assert.equal(isValidAdminAccessKey(TEST_ADMIN_KEY), false);
    } finally {
      env.NODE_ENV = prevNodeEnv;
      if (prevJwt !== undefined) env.JWT_SECRET = prevJwt;
      if (prevAuth !== undefined) env.AUTH_SECRET = prevAuth;
      if (prevSlug !== undefined) env.ADMIN_LOGIN_SLUG = prevSlug;
      if (prevKey !== undefined) env.ADMIN_ACCESS_KEY = prevKey;
    }
  });
});

describe("Strict Zod Input Validation", () => {
  it("rejects extra injected fields via .strict()", () => {
    const parsed = loginSchema.safeParse({
      email: "admin@agentpayroll.com",
      password: "Password@1",
      role: "admin",
      isSuperAdmin: true,
    });
    assert.equal(parsed.success, false);
  });

  it("enforces strong password complexity and allowlisted company on register", () => {
    assert.equal(
      registerSchema.safeParse({
        name: "Rohan Mehta",
        email: "rohan@vetanam.in",
        company: "Dot Phoenix Solutions",
        password: "weak",
        role: "user",
      }).success,
      false
    );

    assert.equal(
      registerSchema.safeParse({
        name: "Rohan Mehta",
        email: "rohan@vetanam.in",
        company: "Unlisted Company",
        password: "K7#mQ9!vR2xL",
        role: "user",
      }).success,
      false
    );

    const valid = registerSchema.safeParse({
      name: "Rohan Mehta",
      email: "rohan@vetanam.in",
      company: "Dot Phoenix Solutions",
      password: "K7#mQ9!vR2xL",
      verificationToken: "verified-otp-token-placeholder-12345",
      role: "user",
    });
    assert.equal(valid.success, true);
    if (valid.success) {
      assert.equal(valid.data.company, "Dot Phoenix Solutions");
    }

    // Missing OTP verification token must fail
    assert.equal(
      registerSchema.safeParse({
        name: "Rohan Mehta",
        email: "rohan@vetanam.in",
        company: "Dot Phoenix Solutions",
        password: "K7#mQ9!vR2xL",
        role: "user",
      }).success,
      false
    );

    // Weak common token must fail even with upper/lower/digit/symbol
    assert.equal(
      registerSchema.safeParse({
        name: "Rohan Mehta",
        email: "rohan@vetanam.in",
        company: "Dot Phoenix Solutions",
        password: "Strong@Password1",
        verificationToken: "verified-otp-token-placeholder-12345",
        role: "user",
      }).success,
      false
    );
  });

  it("rejects invalid currency codes and malformed agent payloads", () => {
    assert.equal(
      calculatePayrollRequestSchema.safeParse({
        periodLabel: "Jan 2027",
        currency: "123",
        lines: [],
      }).success,
      false
    );

    assert.equal(
      registerAgentSchema.safeParse({
        name: "Test Agent",
        role: "Payroll",
        department: "Finance",
        monthlyBudgetCents: 100_000,
        agentModel: "gemini; DROP TABLE users;--",
      }).success,
      false
    );
  });
});
