import type { Signal } from "@/lib/scoring/types";
import { CATEGORY_LABEL } from "@/lib/ui-helpers";

const MAX_POINTS = 44; // largest single-rule weight, for bar scaling

export function SignalBreakdown({ signals }: { signals: Signal[] }) {
  const sorted = [...signals].sort((a, b) => Number(b.hit) - Number(a.hit) || b.points - a.points);
  const fired = sorted.filter((s) => s.hit);

  return (
    <div className="space-y-2.5">
      {sorted.map((s) => {
        const width = s.hit ? Math.max(8, Math.min(100, (s.points / MAX_POINTS) * 100)) : 0;
        return (
          <div
            key={s.id}
            className={`rounded-lg border px-3 py-2.5 transition-colors ${
              s.hit ? "border-border bg-card" : "border-border/40 bg-transparent opacity-50"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm">
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.hit ? "bg-risk-quarantine" : "bg-muted-foreground"}`}
                />
                <span className={s.hit ? "font-medium text-foreground" : "text-muted-foreground"}>
                  {s.label}
                </span>
              </div>
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                {s.hit ? `+${s.points}` : "—"}
              </span>
            </div>

            {s.hit && (
              <>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-risk-quarantine"
                    style={{ width: `${width}%`, transition: "width 600ms ease" }}
                  />
                </div>
                {s.evidence.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {s.evidence.map((e, i) => (
                      <code
                        key={i}
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground/80"
                      >
                        {e}
                      </code>
                    ))}
                    <span className="self-center text-[10px] uppercase tracking-wide text-muted-foreground">
                      {CATEGORY_LABEL[s.category]}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
      {fired.length === 0 && (
        <p className="rounded-lg border border-border/40 px-3 py-4 text-center text-sm text-muted-foreground">
          No risk signals detected.
        </p>
      )}
    </div>
  );
}
