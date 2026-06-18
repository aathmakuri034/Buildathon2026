import { describe, expect, it } from "vitest";
import { classifyWithRules, mergeWithAi } from "../src/lib/scoring/aggregate";
import { SEED_MESSAGES } from "../src/lib/scoring/seed";

describe("rules-only classifier", () => {
  for (const m of SEED_MESSAGES) {
    it(`${m.id} → ${m.expected}`, () => {
      const r = classifyWithRules(m);
      expect(r.action, `${m.id} (score ${r.riskScore})`).toBe(m.expected);
      expect(r.riskScore).toBeGreaterThanOrEqual(0);
      expect(r.riskScore).toBeLessThanOrEqual(100);
      expect(r.signals.length).toBeGreaterThan(0);
    });
  }

  it("legit OTP without a link stays low risk", () => {
    const r = classifyWithRules({ sender: "MyBank", body: "Your code is 123456" });
    expect(r.riskScore).toBeLessThanOrEqual(30);
    expect(r.action).toBe("allow");
  });

  it("merge takes the more cautious score and escalates the action", () => {
    const rules = classifyWithRules({ sender: "x", body: "hello there" });
    const merged = mergeWithAi(rules, { riskScore: 95, category: "phishing", rationale: "novel scam" });
    expect(merged.riskScore).toBe(95);
    expect(merged.action).toBe("delete");
    expect(merged.engine).toBe("rules+ai");
  });
});
