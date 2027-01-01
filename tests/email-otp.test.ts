import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  __resetOtpStoreForTests,
  consumeEmailVerificationToken,
  issueEmailOtp,
  OTP_MAX_ATTEMPTS,
  verifyEmailOtp,
} from "../src/server/auth/email-otp";
import {
  sendOtpSchema,
  strictEmailSchema,
} from "../src/lib/validators/auth";

describe("Strict Email Validation", () => {
  it("accepts valid work email addresses", () => {
    const parsed = strictEmailSchema.safeParse("  Rohan.Mehta@Company.in ");
    assert.equal(parsed.success, true);
    if (parsed.success) assert.equal(parsed.data, "rohan.mehta@company.in");
  });

  it("rejects malformed, double-dot, and disposable emails", () => {
    assert.equal(strictEmailSchema.safeParse("not-an-email").success, false);
    assert.equal(strictEmailSchema.safeParse("a..b@company.com").success, false);
    assert.equal(strictEmailSchema.safeParse(".user@company.com").success, false);
    assert.equal(strictEmailSchema.safeParse("user@mailinator.com").success, false);
    assert.equal(strictEmailSchema.safeParse("user@tempmail.com").success, false);
  });

  it("requires an allowlisted company before sending an OTP", () => {
    assert.equal(
      sendOtpSchema.safeParse({ email: "rohan@company.in" }).success,
      false
    );
    assert.equal(
      sendOtpSchema.safeParse({
        email: "rohan@company.in",
        company: "Invalid Co",
      }).success,
      false
    );
    assert.equal(
      sendOtpSchema.safeParse({
        email: "rohan@company.in",
        company: "Dot Phoenix Solutions",
      }).success,
      true
    );
  });
});

describe("Email OTP Verification Engine", () => {
  beforeEach(() => {
    __resetOtpStoreForTests();
  });

  it("issues a 6-digit OTP, enforces resend cooldown, and verifies once", () => {
    const email = "verify-test@company.in";
    const issued = issueEmailOtp(email);
    assert.equal(issued.ok, true);
    if (!issued.ok) return;

    assert.match(issued.otp, /^\d{6}$/);

    // Immediate resend must be blocked by cooldown
    const resend = issueEmailOtp(email);
    assert.equal(resend.ok, false);
    if (!resend.ok) assert.equal(resend.status, 429);

    const verified = verifyEmailOtp(email, issued.otp);
    assert.equal(verified.ok, true);
    if (!verified.ok) return;

    // Verification token works once for matching email only
    assert.equal(
      consumeEmailVerificationToken(verified.verificationToken, "other@company.in"),
      false
    );
    assert.equal(
      consumeEmailVerificationToken(`${verified.verificationToken}x`, email),
      false
    );
    assert.equal(
      consumeEmailVerificationToken(verified.verificationToken, email),
      true
    );
    // Replay must fail
    assert.equal(
      consumeEmailVerificationToken(verified.verificationToken, email),
      false
    );
  });

  it("invalidates OTP after max failed attempts", () => {
    const email = "lockout@company.in";
    const issued = issueEmailOtp(email);
    assert.equal(issued.ok, true);
    if (!issued.ok) return;

    const wrongOtp = issued.otp === "000000" ? "111111" : "000000";
    for (let i = 0; i < OTP_MAX_ATTEMPTS - 1; i += 1) {
      const attempt = verifyEmailOtp(email, wrongOtp);
      assert.equal(attempt.ok, false);
      if (!attempt.ok) assert.equal(attempt.status, 400);
    }

    const finalAttempt = verifyEmailOtp(email, wrongOtp);
    assert.equal(finalAttempt.ok, false);
    if (!finalAttempt.ok) assert.equal(finalAttempt.status, 429);

    // Even the correct OTP must now fail because the record was deleted
    const afterLockout = verifyEmailOtp(email, issued.otp);
    assert.equal(afterLockout.ok, false);
  });
});
