import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseApiError } from "../src/lib/api-toast";

describe("parseApiError", () => {
  it("returns the first field validation issue when present", () => {
    const message = parseApiError(
      {
        error: "Invalid login credentials",
        issues: {
          email: ["Please enter a valid work email address"],
          password: ["Password is too short"],
        },
      },
      "Fallback error"
    );
    assert.equal(message, "Please enter a valid work email address");
  });

  it("falls back to top-level error string when no issues exist", () => {
    assert.equal(
      parseApiError({ error: "Too many login attempts." }, "Fallback"),
      "Too many login attempts."
    );
  });

  it("strips control characters and truncates oversized messages", () => {
    const raw = `Bad\u0000 input ${"x".repeat(250)}`;
    const parsed = parseApiError({ error: raw }, "Fallback");
    assert.equal(parsed.includes("\u0000"), false);
    assert.equal(parsed.length, 180);
  });

  it("returns fallback for null, primitives, or non-string errors", () => {
    assert.equal(parseApiError(null, "Fallback"), "Fallback");
    assert.equal(parseApiError("raw string", "Fallback"), "Fallback");
    assert.equal(parseApiError({ error: { stack: "secret" } }, "Fallback"), "Fallback");
    assert.equal(parseApiError({ error: "   " }, "Fallback"), "Fallback");
  });
});
