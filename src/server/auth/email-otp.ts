import {
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

export const OTP_TTL_SECONDS = 300; // 5 minutes
export const OTP_RESEND_COOLDOWN_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;
export const VERIFICATION_TOKEN_TTL_SECONDS = 900; // 15 minutes

interface OtpRecord {
  email: string;
  otpHash: string;
  expiresAt: number; // unix seconds
  lastSentAt: number; // unix seconds
  attempts: number;
}

interface VerificationPayload {
  email: string;
  jti: string;
  exp: number;
}

const globalForOtp = globalThis as unknown as {
  __emailOtpRecords?: Map<string, OtpRecord>;
  __consumedOtpTokenIds?: Map<string, number>;
};

function getOtpStore(): Map<string, OtpRecord> {
  if (!globalForOtp.__emailOtpRecords) {
    globalForOtp.__emailOtpRecords = new Map<string, OtpRecord>();
  }
  return globalForOtp.__emailOtpRecords;
}

function getConsumedTokens(): Map<string, number> {
  if (!globalForOtp.__consumedOtpTokenIds) {
    globalForOtp.__consumedOtpTokenIds = new Map<string, number>();
  }
  return globalForOtp.__consumedOtpTokenIds;
}

function getOtpSecret(): string {
  const configured =
    process.env.OTP_SECRET ?? process.env.JWT_SECRET ?? process.env.AUTH_SECRET;
  if (configured && configured.length >= 16) return configured;

  if (process.env.NODE_ENV === "production") {
    throw new Error("Missing required OTP_SECRET / JWT_SECRET in production");
  }

  return "dev-only-vetanam-email-otp-secret-min-32-chars";
}

function hmacHex(input: string): string {
  return createHmac("sha256", getOtpSecret()).update(input).digest("hex");
}

function hashOtp(email: string, otp: string): string {
  return hmacHex(`otp:${email}:${otp}`);
}

function safeEqualHex(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, "utf8");
  const b = Buffer.from(bHex, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function pruneConsumedTokens(now: number) {
  const consumed = getConsumedTokens();
  for (const [jti, exp] of consumed.entries()) {
    if (exp < now) consumed.delete(jti);
  }
}

export function issueEmailOtp(rawEmail: string):
  | {
      ok: true;
      otp: string;
      expiresInSeconds: number;
      cooldownSeconds: number;
    }
  | { ok: false; error: string; status: number; retryAfterSeconds?: number } {
  const email = normalizeEmail(rawEmail);
  const now = nowSeconds();
  const store = getOtpStore();
  const existing = store.get(email);

  if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_SECONDS) {
    const retryAfterSeconds = Math.max(
      1,
      OTP_RESEND_COOLDOWN_SECONDS - (now - existing.lastSentAt)
    );
    return {
      ok: false,
      error: `Please wait ${retryAfterSeconds}s before requesting another code.`,
      status: 429,
      retryAfterSeconds,
    };
  }

  const otp = String(randomInt(100000, 1000000));
  store.set(email, {
    email,
    otpHash: hashOtp(email, otp),
    expiresAt: now + OTP_TTL_SECONDS,
    lastSentAt: now,
    attempts: 0,
  });

  return {
    ok: true,
    otp,
    expiresInSeconds: OTP_TTL_SECONDS,
    cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
  };
}

export function verifyEmailOtp(
  rawEmail: string,
  otp: string
):
  | { ok: true; verificationToken: string; expiresInSeconds: number }
  | { ok: false; error: string; status: number } {
  const email = normalizeEmail(rawEmail);
  const now = nowSeconds();
  const store = getOtpStore();
  const record = store.get(email);

  if (!record) {
    return {
      ok: false,
      error: "No active verification code found. Please request a new code.",
      status: 400,
    };
  }

  if (record.expiresAt <= now) {
    store.delete(email);
    return {
      ok: false,
      error: "Verification code expired. Please request a new code.",
      status: 400,
    };
  }

  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    store.delete(email);
    return {
      ok: false,
      error: "Too many incorrect attempts. Please request a new code.",
      status: 429,
    };
  }

  const expectedHash = hashOtp(email, otp.trim());
  if (!safeEqualHex(expectedHash, record.otpHash)) {
    record.attempts += 1;
    const remaining = OTP_MAX_ATTEMPTS - record.attempts;
    if (remaining <= 0) {
      store.delete(email);
      return {
        ok: false,
        error: "Too many incorrect attempts. Please request a new code.",
        status: 429,
      };
    }
    store.set(email, record);
    return {
      ok: false,
      error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} left.`,
      status: 400,
    };
  }

  store.delete(email);

  const payload: VerificationPayload = {
    email,
    jti: randomBytes(16).toString("hex"),
    exp: now + VERIFICATION_TOKEN_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", getOtpSecret())
    .update(`verify:${encoded}`)
    .digest("base64url");

  return {
    ok: true,
    verificationToken: `${encoded}.${signature}`,
    expiresInSeconds: VERIFICATION_TOKEN_TTL_SECONDS,
  };
}

/**
 * Verify and consume a single-use email verification token during account creation.
 */
export function consumeEmailVerificationToken(
  token: string | undefined | null,
  expectedEmail: string
): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return false;

  const expectedSig = createHmac("sha256", getOtpSecret())
    .update(`verify:${encoded}`)
    .digest("base64url");
  if (!safeEqualHex(providedSig, expectedSig)) return false;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as Partial<VerificationPayload>;
    const now = nowSeconds();
    pruneConsumedTokens(now);

    if (
      !payload.email ||
      !payload.jti ||
      typeof payload.exp !== "number" ||
      payload.exp <= now
    ) {
      return false;
    }

    if (payload.email !== normalizeEmail(expectedEmail)) return false;
    if (getConsumedTokens().has(payload.jti)) return false;

    getConsumedTokens().set(payload.jti, payload.exp);
    return true;
  } catch {
    return false;
  }
}

/** Reset OTP cooldown for deterministic tests only. */
export function __resetOtpStoreForTests() {
  getOtpStore().clear();
  getConsumedTokens().clear();
}
