export interface PasswordRuleResult {
  id: string;
  label: string;
  passed: boolean;
}

export interface PasswordEvaluation {
  valid: boolean;
  score: number; // 0 to 4
  strength: "Weak" | "Fair" | "Strong" | "Very strong";
  rules: PasswordRuleResult[];
  firstError: string | null;
}

const COMMON_WEAK_TOKENS = [
  "password",
  "passw0rd",
  "qwerty",
  "asdfgh",
  "zxcvbn",
  "123456",
  "12345678",
  "000000",
  "111111",
  "admin",
  "welcome",
  "letmein",
  "monkey",
  "dragon",
  "abc123",
  "iloveyou",
  "vetanam",
  "payroll",
] as const;

export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

function containsPersonalInfo(
  lowerPassword: string,
  context?: { email?: string; name?: string }
): boolean {
  if (!context) return false;

  if (context.email) {
    const localPart = context.email.split("@")[0]?.trim().toLowerCase() ?? "";
    if (localPart.length >= 3 && lowerPassword.includes(localPart)) {
      return true;
    }
  }

  if (context.name) {
    const words = context.name
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    if (words.some((word) => lowerPassword.includes(word))) {
      return true;
    }
  }

  return false;
}

export function evaluatePassword(
  password: string,
  context?: { email?: string; name?: string }
): PasswordEvaluation {
  const lower = password.toLowerCase();
  const hasLength =
    password.length >= MIN_PASSWORD_LENGTH &&
    password.length <= MAX_PASSWORD_LENGTH;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^a-zA-Z0-9\s]/.test(password);
  const noSpaces = !/\s/.test(password);
  const noRepeats = !/(.)\1{2,}/.test(password);
  const notCommon = !COMMON_WEAK_TOKENS.some((token) => lower.includes(token));
  const notPersonal = !containsPersonalInfo(lower, context);

  const rules: PasswordRuleResult[] = [
    { id: "length", label: "10+ characters", passed: hasLength },
    { id: "upper", label: "Uppercase letter", passed: hasUpper },
    { id: "lower", label: "Lowercase letter", passed: hasLower },
    { id: "number", label: "Number", passed: hasNumber },
    { id: "special", label: "Special symbol", passed: hasSpecial },
    { id: "spaces", label: "No spaces", passed: password.length > 0 && noSpaces },
    { id: "repeats", label: "No repeated chars", passed: password.length > 0 && noRepeats },
    { id: "common", label: "Not a common word", passed: password.length > 0 && notCommon },
    { id: "personal", label: "No name or email", passed: password.length > 0 && notPersonal },
  ];

  const failed = rules.find((r) => !r.passed) ?? null;
  const valid = failed === null;

  let rawScore = 0;
  if (hasLength) rawScore += 1;
  if (hasUpper && hasLower) rawScore += 1;
  if (hasNumber && hasSpecial) rawScore += 1;
  if (noSpaces && noRepeats && notCommon && notPersonal && password.length >= 12) {
    rawScore += 1;
  }
  const score = valid ? Math.max(3, rawScore) : Math.min(2, rawScore);

  const strength =
    score >= 4
      ? "Very strong"
      : score === 3
        ? "Strong"
        : score === 2
          ? "Fair"
          : "Weak";

  const firstError = !hasLength
    ? `Password must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters`
    : !hasUpper
      ? "Password must include an uppercase letter"
      : !hasLower
        ? "Password must include a lowercase letter"
        : !hasNumber
          ? "Password must include a number"
          : !hasSpecial
            ? "Password must include a special symbol"
            : !noSpaces
              ? "Password cannot contain spaces"
              : !noRepeats
                ? "Password cannot repeat the same character 3+ times in a row"
                : !notCommon
                  ? "Password contains a common weak pattern"
                  : !notPersonal
                    ? "Password cannot include your name or email"
                    : null;

  return { valid, score, strength, rules, firstError };
}
