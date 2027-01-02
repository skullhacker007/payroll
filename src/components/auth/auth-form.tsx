"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { TulaMark } from "@/components/brand/vetanam-logo";
import { useToast } from "@/components/ui/toast";
import { parseApiError } from "@/lib/api-toast";
import {
  evaluatePassword,
  MIN_PASSWORD_LENGTH,
} from "@/lib/password-policy";
import {
  COMPANY_OPTIONS,
  type UserRole,
} from "@/lib/validators/auth";

interface AuthFormProps {
  role: UserRole;
  demoEmail?: string;
  demoPassword?: string;
  adminSlug?: string;
  showDevDemoLogin?: boolean;
}

export function AuthForm({
  role,
  demoEmail = "",
  demoPassword = "",
  adminSlug,
  showDevDemoLogin = false,
}: AuthFormProps) {
  const router = useRouter();
  const toast = useToast();
  const isAdmin = role === "admin";
  const isHr = role === "hr";
  const isPrivileged = isAdmin || isHr;
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminAccessKey, setAdminAccessKey] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showAccessKey, setShowAccessKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [devDemoLoading, setDevDemoLoading] = useState(false);

  // Email OTP verification state (Create account only)
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);

  const effectiveMode = isPrivileged ? "signin" : mode;
  const isSignup = effectiveMode === "signup" && !isPrivileged;
  const normalizedEmail = email.trim().toLowerCase();
  const isEmailVerified =
    Boolean(verificationToken) && verifiedEmail === normalizedEmail;

  function resetFormState() {
    setName("");
    setCompany("");
    setEmail("");
    setPassword("");
    setAdminAccessKey("");
    setShowPassword(false);
    setShowAccessKey(false);
    setOtp("");
    setOtpSent(false);
    setOtpCooldown(0);
    setVerifiedEmail(null);
    setVerificationToken(null);
  }

  // Wipe cached form state when restored from browser back/forward cache (bfcache)
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        resetFormState();
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setTimeout(() => setOtpCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [otpCooldown]);

  const passwordCheck = useMemo(
    () => (isSignup ? evaluatePassword(password, { email, name }) : null),
    [isSignup, password, email, name]
  );

  function handleModeSwitch(nextMode: "signin" | "signup") {
    if (nextMode === mode) return;
    resetFormState();
    setMode(nextMode);
  }

  function fillDemoCredentials() {
    resetFormState();
    setMode("signin");
    setEmail(demoEmail);
    setPassword(demoPassword);
    toast.info("Demo credentials filled", "Click Sign in to continue.");
  }

  async function handleDevAdminLogin() {
    if (devDemoLoading || loading) return;
    setDevDemoLoading(true);
    try {
      const response = await fetch("/api/auth/dev-admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(adminSlug ? { slug: adminSlug } : {}),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Demo sign in failed",
          parseApiError(data, "Unable to sign in right now.")
        );
        return;
      }
      router.replace(data?.redirectTo ?? "/admin");
      router.refresh();
    } catch {
      toast.error("Network error", "Unable to reach the server.");
    } finally {
      setDevDemoLoading(false);
    }
  }

  async function handleDevHrLogin() {
    if (devDemoLoading || loading) return;
    setDevDemoLoading(true);
    try {
      const response = await fetch("/api/auth/dev-hr-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Demo sign in failed",
          parseApiError(data, "Unable to sign in right now.")
        );
        return;
      }
      router.replace(data?.redirectTo ?? "/hr");
      router.refresh();
    } catch {
      toast.error("Network error", "Unable to reach the server.");
    } finally {
      setDevDemoLoading(false);
    }
  }

  async function handleDevUserLogin() {
    if (devDemoLoading || loading) return;
    setDevDemoLoading(true);
    try {
      const response = await fetch("/api/auth/dev-user-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(
          "Demo sign in failed",
          parseApiError(data, "Unable to sign in right now.")
        );
        return;
      }
      router.replace(data?.redirectTo ?? "/user");
      router.refresh();
    } catch {
      toast.error("Network error", "Unable to reach the server.");
    } finally {
      setDevDemoLoading(false);
    }
  }

  function handleEmailChange(nextValue: string) {
    setEmail(nextValue);
    const nextNormalized = nextValue.trim().toLowerCase();
    if (verifiedEmail && verifiedEmail !== nextNormalized) {
      setVerifiedEmail(null);
      setVerificationToken(null);
    }
    if (otpSent && nextNormalized !== verifiedEmail) {
      setOtpSent(false);
      setOtp("");
    }
  }

  async function handleSendOtp() {
    if (!company) {
      toast.error("Company required", "Please select your company first.");
      return;
    }

    if (!normalizedEmail) {
      toast.error("Email required", "Please enter your work email first.");
      return;
    }

    setOtpSending(true);
    try {
      const response = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, company }),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: unknown;
        issues?: Record<string, string[] | undefined>;
        cooldownSeconds?: number;
      } | null;

      if (!response.ok) {
        toast.error(
          "Could not send code",
          parseApiError(data, "Unable to send verification code.")
        );
        return;
      }

      setOtpSent(true);
      setOtp("");
      setOtpCooldown(data?.cooldownSeconds ?? 60);
      toast.success(
        "Verification code sent",
        "Enter the 6-digit code sent to your email."
      );
    } catch {
      toast.error("Connection error", "Unable to reach the server.");
    } finally {
      setOtpSending(false);
    }
  }

  async function handleVerifyOtp() {
    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      toast.error("Invalid code", "Enter the 6-digit verification code.");
      return;
    }

    setOtpVerifying(true);
    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, otp: cleanOtp }),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: unknown;
        issues?: Record<string, string[] | undefined>;
        verificationToken?: string;
      } | null;

      if (!response.ok || !data?.verificationToken) {
        toast.error(
          "Verification failed",
          parseApiError(data, "Invalid or expired verification code.")
        );
        return;
      }

      setVerificationToken(data.verificationToken);
      setVerifiedEmail(normalizedEmail);
      setOtpSent(false);
      setOtp("");
      toast.success("Email verified", "You can now create your account.");
    } catch {
      toast.error("Connection error", "Unable to reach the server.");
    } finally {
      setOtpVerifying(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSignup && !isEmailVerified) {
      toast.error(
        "Verify your email",
        "Please verify your work email with OTP before creating an account."
      );
      return;
    }

    if (isSignup && passwordCheck && !passwordCheck.valid) {
      toast.error(
        "Weak password",
        passwordCheck.firstError ?? "Please meet all password requirements."
      );
      return;
    }

    setLoading(true);

    try {
      const endpoint =
        effectiveMode === "signin" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        effectiveMode === "signin"
          ? isAdmin
            ? { email, password, role, adminAccessKey, adminSlug }
            : { email, password, role }
          : { name, email, company, password, verificationToken, role };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: unknown;
        issues?: Record<string, string[] | undefined>;
        redirectTo?: string;
      } | null;

      if (!response.ok) {
        const message = parseApiError(
          data,
          response.status === 429
            ? "Too many attempts. Please wait and try again."
            : "Authentication failed. Please try again."
        );
        toast.error(
          effectiveMode === "signin"
            ? "Sign-in failed"
            : "Could not create account",
          message
        );
        return;
      }

      toast.success(
        effectiveMode === "signin" ? "Signed in" : "Account created",
        "Redirecting to your workspace..."
      );
      resetFormState();
      router.push(
        data?.redirectTo ?? (isAdmin ? "/admin" : isHr ? "/hr" : "/user")
      );
      router.refresh();
    } catch {
      toast.error(
        "Connection error",
        "Unable to reach the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="@container w-full max-w-[400px] min-w-0 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center justify-center gap-2.5">
        <TulaMark
          className={`h-7 w-7 shrink-0 ${isAdmin ? "text-[#0A2540]" : "text-[#0B5FFF]"}`}
        />
        <h1 className="whitespace-nowrap text-xl font-bold tracking-tight text-[#0A2540] sm:text-2xl">
          {effectiveMode === "signin"
            ? isAdmin
              ? "Authorized sign in"
              : isHr
                ? "HR Portal sign in"
                : "Sign in"
            : "Create account"}
        </h1>
      </div>

      {!isPrivileged && (
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={effectiveMode === "signin"}
            onClick={() => handleModeSwitch("signin")}
            className={`min-h-10 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] ${
              effectiveMode === "signin"
                ? "bg-white text-[#0A2540] shadow-xs"
                : "text-slate-600 hover:text-[#0A2540]"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={effectiveMode === "signup"}
            onClick={() => handleModeSwitch("signup")}
            className={`min-h-10 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] ${
              effectiveMode === "signup"
                ? "bg-white text-[#0A2540] shadow-xs"
                : "text-slate-600 hover:text-[#0A2540]"
            }`}
          >
            Create account
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} autoComplete="off" className="mt-6 space-y-4">
        {effectiveMode === "signup" && !isPrivileged && (
          <div className="space-y-4">
            <div className="min-w-0">
              <label
                htmlFor="full-name"
                className="block text-xs font-medium text-slate-700"
              >
                Full name
              </label>
              <input
                id="full-name"
                name="name"
                type="text"
                required
                autoComplete="off"
                enterKeyHint="next"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rohan Mehta"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-[#0A2540] outline-none transition placeholder:text-slate-400 focus:border-[#0B5FFF] focus:ring-2 focus:ring-blue-100 sm:text-sm"
              />
            </div>

            <div className="min-w-0">
              <label
                htmlFor="company"
                className="block text-xs font-medium text-slate-700"
              >
                Company
              </label>
              <select
                id="company"
                name="company"
                required
                autoComplete="off"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-[#0A2540] outline-none transition focus:border-[#0B5FFF] focus:ring-2 focus:ring-blue-100 sm:text-sm"
              >
                <option value="" disabled>
                  Select company
                </option>
                {COMPANY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="email"
            className="flex items-center justify-between text-xs font-medium text-slate-700"
          >
            <span>Work email</span>
            {isSignup && isEmailVerified && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Verified
              </span>
            )}
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="email"
              name="email"
              type="email"
              required
              disabled={isSignup && !company}
              autoComplete="off"
              spellCheck={false}
              autoCapitalize="none"
              enterKeyHint="next"
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              placeholder={
                isSignup && !company ? "Select company first" : "you@company.com"
              }
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-[#0A2540] outline-none transition placeholder:text-slate-400 focus:border-[#0B5FFF] focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 sm:text-sm"
            />
            {isSignup && !isEmailVerified && (
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={!company || otpSending || otpCooldown > 0}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#0B5FFF] transition hover:border-[#0B5FFF] hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {otpSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : otpCooldown > 0 ? (
                  `${otpCooldown}s`
                ) : otpSent ? (
                  "Resend"
                ) : (
                  "Verify"
                )}
              </button>
            )}
          </div>

          {isSignup && otpSent && !isEmailVerified && (
            <div className="mt-2.5 flex gap-2">
              <input
                id="email-otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit OTP"
                aria-label="6-digit email verification code"
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base tracking-[0.2em] text-[#0A2540] outline-none transition placeholder:tracking-normal placeholder:font-sans placeholder:text-slate-400 focus:border-[#0B5FFF] focus:ring-2 focus:ring-blue-100 sm:text-sm"
              />
              <button
                type="button"
                onClick={handleVerifyOtp}
                disabled={otpVerifying || otp.length !== 6}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-[#0A2540] px-4 text-xs font-semibold text-white transition hover:bg-[#0B5FFF] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {otpVerifying ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  "Confirm"
                )}
              </button>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-medium text-slate-700"
          >
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={effectiveMode === "signup" ? MIN_PASSWORD_LENGTH : 6}
              autoComplete={
                effectiveMode === "signin" ? "off" : "new-password"
              }
              enterKeyHint={isAdmin ? "next" : "done"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-12 text-base text-[#0A2540] outline-none transition placeholder:text-slate-400 focus:border-[#0B5FFF] focus:ring-2 focus:ring-blue-100 sm:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-[#0A2540] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B5FFF]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          {isSignup && passwordCheck && password.length > 0 && (
            <div className="mt-2.5 space-y-2">
              <div className="flex items-center gap-2">
                <div className="grid flex-1 grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((segment) => (
                    <span
                      key={segment}
                      className={`h-1 rounded-full transition-colors ${
                        segment <= passwordCheck.score
                          ? passwordCheck.score >= 3
                            ? "bg-emerald-500"
                            : passwordCheck.score === 2
                              ? "bg-amber-500"
                              : "bg-red-500"
                          : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
                <span
                  className={`shrink-0 text-[11px] font-semibold ${
                    passwordCheck.score >= 3
                      ? "text-emerald-700"
                      : passwordCheck.score === 2
                        ? "text-amber-700"
                        : "text-red-600"
                  }`}
                >
                  {passwordCheck.strength}
                </span>
              </div>

              <ul
                aria-label="Password requirements"
                className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]"
              >
                {passwordCheck.rules.map((rule) => (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-1 whitespace-nowrap ${
                      rule.passed ? "text-emerald-700" : "text-slate-500"
                    }`}
                  >
                    <Check
                      className={`h-3 w-3 shrink-0 ${
                        rule.passed ? "opacity-100" : "opacity-25"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{rule.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {isAdmin && (
          <div>
            <label
              htmlFor="admin-access-key"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#0B5FFF]" aria-hidden="true" />
              Security passkey
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-access-key"
                name="adminAccessKey"
                type={showAccessKey ? "text" : "password"}
                required
                autoComplete="off"
                spellCheck={false}
                autoCapitalize="none"
                enterKeyHint="done"
                value={adminAccessKey}
                onChange={(e) => setAdminAccessKey(e.target.value)}
                placeholder="Enter passkey"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-12 text-base text-[#0A2540] outline-none transition placeholder:text-slate-400 focus:border-[#0B5FFF] focus:ring-2 focus:ring-blue-100 sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowAccessKey((prev) => !prev)}
                aria-label={showAccessKey ? "Hide passkey" : "Show passkey"}
                aria-pressed={showAccessKey}
                className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-[#0A2540] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B5FFF]"
              >
                {showAccessKey ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || devDemoLoading}
          aria-busy={loading}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B5FFF] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0042C7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] active:scale-[0.99] disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {effectiveMode === "signin" ? "Signing in..." : "Creating account..."}
            </>
          ) : effectiveMode === "signin" ? (
            "Sign in"
          ) : (
            "Create account"
          )}
        </button>
      </form>

      {isAdmin && showDevDemoLogin && adminSlug && (
        <div className="mt-4">
          <button
            type="button"
            onClick={handleDevAdminLogin}
            disabled={loading || devDemoLoading}
            aria-busy={devDemoLoading}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-[#0A2540] transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] active:scale-[0.99] disabled:opacity-60"
          >
            {devDemoLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Signing in...
              </>
            ) : (
              "Demo admin login"
            )}
          </button>
        </div>
      )}

      {isHr && showDevDemoLogin && (
        <div className="mt-4">
          <button
            type="button"
            onClick={handleDevHrLogin}
            disabled={loading || devDemoLoading}
            aria-busy={devDemoLoading}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-[#0A2540] transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] active:scale-[0.99] disabled:opacity-60"
          >
            {devDemoLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Signing in...
              </>
            ) : (
              "Demo HR login"
            )}
          </button>
        </div>
      )}

      {!isPrivileged && effectiveMode === "signin" && showDevDemoLogin && (
        <div className="mt-5 pt-4 border-t border-slate-100">
          <p className="mb-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Quick Demo Access
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleDevUserLogin}
              disabled={loading || devDemoLoading}
              aria-busy={devDemoLoading}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-2 text-xs font-semibold text-[#0A2540] transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] active:scale-[0.98] disabled:opacity-60"
            >
              {devDemoLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                "User"
              )}
            </button>
            <button
              type="button"
              onClick={handleDevHrLogin}
              disabled={loading || devDemoLoading}
              aria-busy={devDemoLoading}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-blue-50 px-2 text-xs font-semibold text-[#0B5FFF] transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] active:scale-[0.98] disabled:opacity-60"
            >
              {devDemoLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                "HR"
              )}
            </button>
            <button
              type="button"
              onClick={handleDevAdminLogin}
              disabled={loading || devDemoLoading}
              aria-busy={devDemoLoading}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-2 text-xs font-semibold text-[#0A2540] transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B5FFF] active:scale-[0.98] disabled:opacity-60"
            >
              {devDemoLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                "Admin"
              )}
            </button>
          </div>
        </div>
      )}

      {!isPrivileged && effectiveMode === "signin" && demoEmail && demoPassword && (
        <div className="mt-5 flex flex-col gap-3 rounded-xl bg-slate-50 p-3 @xs:flex-row @xs:items-center @xs:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-500">
              Demo account
            </p>
            <p className="truncate font-mono text-xs text-slate-700">
              {demoEmail}
            </p>
            <p className="font-mono text-xs text-slate-500">{demoPassword}</p>
          </div>
          <button
            type="button"
            onClick={fillDemoCredentials}
            className="inline-flex min-h-9 w-full shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-[#0B5FFF] transition hover:border-[#0B5FFF] hover:bg-blue-50 @xs:w-auto"
          >
            Use demo
          </button>
        </div>
      )}
    </section>
  );
}
