import type { RiskAction, RiskCategory } from "./scoring/types";

export const ACTION_META: Record<
  RiskAction,
  { label: string; color: string; bg: string; ring: string; desc: string }
> = {
  allow: {
    label: "Allow",
    color: "text-risk-allow",
    bg: "bg-risk-allow/15",
    ring: "ring-risk-allow/30",
    desc: "Delivered to inbox",
  },
  flag: {
    label: "Flag",
    color: "text-risk-flag",
    bg: "bg-risk-flag/15",
    ring: "ring-risk-flag/30",
    desc: "Delivered with a warning",
  },
  quarantine: {
    label: "Quarantine",
    color: "text-risk-quarantine",
    bg: "bg-risk-quarantine/15",
    ring: "ring-risk-quarantine/30",
    desc: "Moved to junk, hidden from inbox",
  },
  delete: {
    label: "Delete",
    color: "text-risk-delete",
    bg: "bg-risk-delete/15",
    ring: "ring-risk-delete/30",
    desc: "Recommended for deletion (with undo)",
  },
};

export const CATEGORY_LABEL: Record<RiskCategory, string> = {
  legitimate: "Legitimate",
  promotion: "Promotion",
  spam: "Spam",
  smishing: "Smishing",
  phishing: "Phishing",
  impersonation: "Impersonation",
  financial_scam: "Financial scam",
  prize_scam: "Prize scam",
};

export function riskColorVar(score: number): string {
  if (score <= 30) return "var(--risk-allow)";
  if (score <= 60) return "var(--risk-flag)";
  if (score <= 85) return "var(--risk-quarantine)";
  return "var(--risk-delete)";
}

/** Wrap matched evidence substrings in the message body with a highlight mark. */
export function highlightEvidence(body: string, evidence: string[]): { text: string; mark: boolean }[] {
  const needles = [...new Set(evidence.filter((e) => e && body.toLowerCase().includes(e.toLowerCase())))]
    .sort((a, b) => b.length - a.length);
  if (!needles.length) return [{ text: body, mark: false }];

  const segments: { text: string; mark: boolean }[] = [];
  let rest = body;
  // Greedy single-pass highlight per needle occurrence.
  const lowerNeedles = needles.map((n) => n.toLowerCase());
  while (rest.length) {
    let bestIdx = -1;
    let bestLen = 0;
    for (let i = 0; i < lowerNeedles.length; i++) {
      const idx = rest.toLowerCase().indexOf(lowerNeedles[i]);
      if (idx !== -1 && (bestIdx === -1 || idx < bestIdx)) {
        bestIdx = idx;
        bestLen = lowerNeedles[i].length;
      }
    }
    if (bestIdx === -1) {
      segments.push({ text: rest, mark: false });
      break;
    }
    if (bestIdx > 0) segments.push({ text: rest.slice(0, bestIdx), mark: false });
    segments.push({ text: rest.slice(bestIdx, bestIdx + bestLen), mark: true });
    rest = rest.slice(bestIdx + bestLen);
  }
  return segments;
}
