import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluatePassword } from "../src/lib/password-policy";

describe("Password Policy (zero weak passwords)", () => {
  it("accepts a strong unique password", () => {
    const result = evaluatePassword("K7#mQ9!vR2xL", {
      email: "rohan@vetanam.in",
      name: "Rohan Mehta",
    });
    assert.equal(result.valid, true);
    assert.equal(result.firstError, null);
    assert.equal(result.strength, "Very strong");
  });

  it("rejects short, missing-class, and whitespace passwords", () => {
    assert.equal(evaluatePassword("Ab1!xy").valid, false);
    assert.equal(evaluatePassword("lowercase1!").valid, false);
    assert.equal(evaluatePassword("UPPERCASE1!").valid, false);
    assert.equal(evaluatePassword("NoNumbersHere!").valid, false);
    assert.equal(evaluatePassword("NoSpecial1234").valid, false);
    assert.equal(evaluatePassword("K7#m Q9!vR2x").valid, false);
  });

  it("blocks repeated characters, common weak words, and personal info", () => {
    assert.equal(evaluatePassword("K7#aaaQ9!vR2").valid, false);
    assert.equal(evaluatePassword("Strong@Password1").valid, false);
    assert.equal(evaluatePassword("MyVetanam#2027").valid, false);

    assert.equal(
      evaluatePassword("Rohan#9821!xZ", {
        email: "r.mehta@company.com",
        name: "Rohan Mehta",
      }).valid,
      false
    );

    assert.equal(
      evaluatePassword("Kiran#9821!xZ", {
        email: "kiran@company.com",
        name: "Asha Rao",
      }).valid,
      false
    );
  });
});
