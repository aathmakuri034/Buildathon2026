import { useState } from "react";
import { Loader2, Sparkles, ShieldCheck } from "lucide-react";
import type { ClassifyResult, SmsInput } from "@/lib/scoring/types";
import { ACTION_META, CATEGORY_LABEL, highlightEvidence } from "@/lib/ui-helpers";
import { RiskGauge } from "./RiskGauge";
import { SignalBreakdown } from "./SignalBreakdown";

interface Props {
  message: SmsInput;
  result: ClassifyResult;
  onEnhance?: () => Promise<void> | void;
  enhancing?: boolean;
}

export function MessageDetail({ message, result, onEnhance, enhancing }: Props) {
  const meta = ACTION_META[result.action];
  const allEvidence = result.signals.flatMap((s) => (s.hit ? s.evidence : []));
  const [segments] = useState(() => highlightEvidence(message.body, allEvidence));

  return (
    <div className="space-y-5">
      {/* Header: gauge + verdict */}
      <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:gap-6">
        <RiskGauge score={result.riskScore} />
        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ring-1 ${meta.bg} ${meta.color} ${meta.ring}`}>
              {meta.label}
            </span>
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {CATEGORY_LABEL[result.category]}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] uppercase tracking-wide text-muted-foreground">
              {result.engine === "rules+ai" ? <Sparkles className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
              {result.engine}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{meta.desc}</p>
          <p className="mt-1 text-sm text-foreground/90">{result.rationale}</p>
        </div>
      </div>

      {/* Original message with evidence highlighted */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono">From: {message.sender}</span>
          {onEnhance && (
            <button
              onClick={() => onEnhance()}
              disabled={enhancing || result.engine === "rules+ai"}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
            >
              {enhancing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
              {result.engine === "rules+ai" ? "AI applied" : "Analyze with AI"}
            </button>
          )}
        </div>
        <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground">
          {segments.map((seg, i) =>
            seg.mark ? (
              <mark key={i} className="rounded bg-risk-delete/25 px-0.5 text-foreground">
                {seg.text}
              </mark>
            ) : (
              <span key={i}>{seg.text}</span>
            ),
          )}
        </p>
      </div>

      {/* Per-signal breakdown */}
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Signal breakdown
        </h3>
        <SignalBreakdown signals={result.signals} />
      </div>
    </div>
  );
}
