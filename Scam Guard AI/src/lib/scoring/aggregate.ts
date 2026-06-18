import { runRules } from "./rules";
import {
  ACTION_BANDS,
  type ClassifyResult,
  type RiskAction,
  type RiskCategory,
  type Signal,
  type SmsInput,
} from "./types";

const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));

export function actionForScore(score: number): RiskAction {
  for (const band of ACTION_BANDS) if (score <= band.max) return band.action;
  return "delete";
}

export function appleBucketFor(score: number, category: RiskCategory): "none" | "promotion" | "transaction" | "junk" {
  if (category === "legitimate") return score > 60 ? "junk" : "none";
  if (category === "promotion") return score >= 31 ? "promotion" : "none";
  if (score >= 61) return "junk";
  if (score >= 31) return "promotion";
  return "none";
}

/** Pick the dominant category from the firing signals' weighted contribution. */
function dominantCategory(signals: Signal[], score: number): RiskCategory {
  const fired = signals.filter((s) => s.hit);
  if (!fired.length || score <= 30) {
    // Low score: promotional if promo signal fired, else legitimate.
    return fired.some((s) => s.category === "promotion") ? "promotion" : "legitimate";
  }
  const totals = new Map<RiskCategory, number>();
  for (const s of fired) totals.set(s.category, (totals.get(s.category) ?? 0) + s.points);
  let best: RiskCategory = "spam";
  let bestPoints = -1;
  for (const [cat, pts] of totals) {
    if (cat === "promotion" && score > 60) continue; // promo can't win on high-risk msgs
    if (pts > bestPoints) {
      best = cat;
      bestPoints = pts;
    }
  }
  return best;
}

const ACTION_VERB: Record<RiskAction, string> = {
  allow: "Allowed",
  flag: "Flagged for review",
  quarantine: "Quarantined",
  delete: "Recommended for deletion",
};

function buildRationale(score: number, action: RiskAction, fired: Signal[]): string {
  if (!fired.length) {
    return `${ACTION_VERB[action]} — no scam indicators detected (risk ${score}/100).`;
  }
  const top = [...fired].sort((a, b) => b.points - a.points).slice(0, 3).map((s) => s.label.toLowerCase());
  return `${ACTION_VERB[action]} at risk ${score}/100. Key signals: ${top.join(", ")}.`;
}

/** Deterministic rules-only classification. Pure & synchronous. */
export function classifyWithRules(input: SmsInput): ClassifyResult {
  const signals = runRules(input);
  const rawTotal = signals.reduce((sum, s) => sum + s.points, 0);
  const riskScore = clamp(Math.round(rawTotal));
  const category = dominantCategory(signals, riskScore);
  const action = actionForScore(riskScore);
  const fired = signals.filter((s) => s.hit);
  return {
    riskScore,
    category,
    action,
    signals,
    rationale: buildRationale(riskScore, action, fired),
    engine: "rules",
    appleBucket: appleBucketFor(riskScore, category),
  };
}

/**
 * Merge the deterministic rules result with an AI assessment.
 * The more cautious score wins; both rationales are preserved.
 */
export function mergeWithAi(
  rules: ClassifyResult,
  ai: { riskScore: number; category: RiskCategory; rationale: string } | null,
): ClassifyResult {
  if (!ai) return rules;
  const riskScore = clamp(Math.round(Math.max(rules.riskScore, ai.riskScore)));
  const aiWon = ai.riskScore >= rules.riskScore;
  const category = aiWon ? ai.category : rules.category;
  const action = actionForScore(riskScore);
  return {
    ...rules,
    riskScore,
    category,
    action,
    engine: "rules+ai",
    appleBucket: appleBucketFor(riskScore, category),
    rationale: `${buildRationale(riskScore, action, rules.signals.filter((s) => s.hit))} AI: ${ai.rationale}`,
  };
}
