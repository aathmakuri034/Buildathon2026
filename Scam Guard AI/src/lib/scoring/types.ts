// Shared scoring types. Mirror these in the Swift app (Codable structs).

export type RiskAction = "allow" | "flag" | "quarantine" | "delete";

export type RiskCategory =
  | "legitimate"
  | "promotion"
  | "spam"
  | "smishing"
  | "phishing"
  | "impersonation"
  | "financial_scam"
  | "prize_scam";

/** A single detector's contribution to the overall risk score. */
export interface Signal {
  /** Stable identifier, e.g. "url_shortener". */
  id: string;
  /** Human-readable label for the UI. */
  label: string;
  /** Points this signal contributed to the raw risk total (0–100). */
  points: number;
  /** Whether the detector fired. */
  hit: boolean;
  /** Matched substrings / reasons, surfaced as highlighted evidence. */
  evidence: string[];
  /** Which category this signal pushes toward. */
  category: RiskCategory;
}

export interface SmsInput {
  sender: string;
  body: string;
  receivedAt?: string;
}

export interface ClassifyResult {
  /** 0–100, clamped. */
  riskScore: number;
  category: RiskCategory;
  action: RiskAction;
  /** All detectors, including ones that did not fire (for the breakdown UI). */
  signals: Signal[];
  /** Plain-language explanation of the decision. */
  rationale: string;
  /** "rules" | "rules+ai" — how this result was produced. */
  engine: "rules" | "rules+ai";
  /** Apple ILMessageFilterAction equivalent for the iOS extension. */
  appleBucket: "none" | "promotion" | "transaction" | "junk";
}

export const ACTION_BANDS: { max: number; action: RiskAction }[] = [
  { max: 30, action: "allow" },
  { max: 60, action: "flag" },
  { max: 85, action: "quarantine" },
  { max: 100, action: "delete" },
];
