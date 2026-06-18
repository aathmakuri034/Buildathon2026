import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Shield, Inbox, FlaskConical, AlertTriangle, ChevronLeft, Loader2, Smartphone } from "lucide-react";
import { classifyWithRules } from "@/lib/scoring/aggregate";
import { SEED_MESSAGES } from "@/lib/scoring/seed";
import type { ClassifyResult, SmsInput } from "@/lib/scoring/types";
import { classifySms } from "@/lib/classify.functions";
import { ACTION_META, CATEGORY_LABEL } from "@/lib/ui-helpers";
import { MessageDetail } from "@/components/MessageDetail";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SMS Scam Shield — AI risk scoring for text messages" },
      {
        name: "description",
        content:
          "Paste or simulate a text message and see a transparent, per-signal scam risk score with a recommended action: allow, flag, quarantine or delete.",
      },
    ],
  }),
  component: Index,
});

type Tab = "inbox" | "simulate" | "edge";

interface Item extends SmsInput {
  id: string;
  result: ClassifyResult;
}

function ActionChip({ result }: { result: ClassifyResult }) {
  const meta = ACTION_META[result.action];
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${meta.bg} ${meta.color} ${meta.ring}`}>
      {meta.label} · {result.riskScore}
    </span>
  );
}

function Index() {
  const enhance = useServerFn(classifySms);
  const [tab, setTab] = useState<Tab>("inbox");

  const initialItems = useMemo<Item[]>(
    () =>
      SEED_MESSAGES.filter((m) => !m.id.startsWith("edge")).map((m) => ({
        ...m,
        result: classifyWithRules(m),
      })),
    [],
  );
  const [items, setItems] = useState<Item[]>(initialItems);
  const [selectedId, setSelectedId] = useState<string | null>(initialItems[0]?.id ?? null);
  const [enhancingId, setEnhancingId] = useState<string | null>(null);

  const selected = items.find((i) => i.id === selectedId) ?? null;

  async function enhanceItem(item: Item) {
    setEnhancingId(item.id);
    try {
      const result = (await enhance({ data: { sender: item.sender, body: item.body, useAi: true } })) as ClassifyResult;
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, result } : i)));
    } catch (e) {
      console.error(e);
    } finally {
      setEnhancingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Shield className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h1 className="text-lg font-semibold leading-tight">SMS Scam Shield</h1>
            <p className="text-xs text-muted-foreground">AI risk scoring · rules + Lovable AI</p>
          </div>
          <a
            href="#ios"
            className="hidden items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground sm:inline-flex"
          >
            <Smartphone className="h-3.5 w-3.5" /> iOS app
          </a>
        </div>
        {/* Tabs */}
        <div className="mx-auto flex max-w-6xl gap-1 px-4">
          {([
            ["inbox", "Inbox", Inbox],
            ["simulate", "Simulate", FlaskConical],
            ["edge", "Edge cases", AlertTriangle],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                tab === id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === "inbox" && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
            {/* List */}
            <div className={`${selected ? "hidden lg:block" : "block"} space-y-2`}>
              {items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full rounded-xl border px-3.5 py-3 text-left transition ${
                    selectedId === item.id ? "border-primary bg-card" : "border-border bg-card/50 hover:bg-card"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-sm font-medium">{item.sender}</span>
                    <ActionChip result={item.result} />
                  </div>
                  <p className="mt-1 truncate text-sm text-muted-foreground">{item.body}</p>
                </button>
              ))}
            </div>

            {/* Detail */}
            <div className={`${selected ? "block" : "hidden lg:block"}`}>
              {selected ? (
                <>
                  <button
                    onClick={() => setSelectedId(null)}
                    className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground lg:hidden"
                  >
                    <ChevronLeft className="h-4 w-4" /> Back to inbox
                  </button>
                  <MessageDetail
                    message={selected}
                    result={selected.result}
                    onEnhance={() => enhanceItem(selected)}
                    enhancing={enhancingId === selected.id}
                  />
                </>
              ) : (
                <div className="grid h-full place-items-center rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                  Select a message to see its risk breakdown.
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "simulate" && <Simulate enhance={enhance} />}

        {tab === "edge" && <EdgeCases />}

        <IosSection />
      </main>
    </div>
  );
}

function Simulate({ enhance }: { enhance: ReturnType<typeof useServerFn<typeof classifySms>> }) {
  const [sender, setSender] = useState("USPS-Info");
  const [body, setBody] = useState(
    "USPS: your package is held due to an unpaid fee. Pay now to release it: http://usps-redelivery.top/track",
  );
  const [result, setResult] = useState<ClassifyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run() {
    if (!sender.trim() || !body.trim()) return;
    setLoading(true);
    setErr(null);
    try {
      const r = (await enhance({ data: { sender, body, useAi: true } })) as ClassifyResult;
      setResult(r);
    } catch (e) {
      console.error(e);
      setErr("Classification failed. The AI layer may be rate-limited — try again shortly.");
      setResult(classifyWithRules({ sender, body }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Sender
          </label>
          <input
            value={sender}
            onChange={(e) => setSender(e.target.value)}
            className="w-full rounded-lg border border-border bg-card px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Message body
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={6}
            className="w-full resize-none rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <button
          onClick={run}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />}
          Analyze message
        </button>
        {err && <p className="text-sm text-risk-flag">{err}</p>}
      </div>
      <div>
        {result ? (
          <MessageDetail message={{ sender, body }} result={result} />
        ) : (
          <div className="grid h-full place-items-center rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            Enter a message and analyze it to see the live scoring.
          </div>
        )}
      </div>
    </div>
  );
}

function EdgeCases() {
  const cases = useMemo(
    () => SEED_MESSAGES.filter((m) => m.edgeCase).map((m) => ({ ...m, result: classifyWithRules(m) })),
    [],
  );
  const [openId, setOpenId] = useState<string | null>(cases[0]?.id ?? null);

  return (
    <div className="space-y-3">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Tricky messages that defeat naive keyword filters — homoglyph domains, punycode lookalikes,
        spaced-out text, fake OTPs and link-free social engineering. Each shows how the engine reasons.
      </p>
      {cases.map((c) => {
        const open = openId === c.id;
        const meta = ACTION_META[c.result.action];
        return (
          <div key={c.id} className="overflow-hidden rounded-xl border border-border bg-card">
            <button
              onClick={() => setOpenId(open ? null : c.id)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left"
            >
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${meta.bg} ${meta.color} ${meta.ring}`}>
                {c.result.riskScore}
              </span>
              <span className="flex-1 truncate text-sm font-medium">{c.note}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{CATEGORY_LABEL[c.result.category]}</span>
            </button>
            {open && (
              <div className="border-t border-border p-4">
                <MessageDetail message={c} result={c.result} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function IosSection() {
  return (
    <section id="ios" className="mt-12 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <Smartphone className="h-5 w-5 text-primary" />
        <h2 className="text-base font-semibold">Native iOS app</h2>
      </div>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        The same scoring engine ships as a SwiftUI app plus an SMS Filter Extension
        (<code className="rounded bg-muted px-1 font-mono text-xs">ILMessageFilterExtension</code>).
        The extension filters unknown senders on-device or defers to this endpoint:
      </p>
      <code className="mt-3 block overflow-x-auto rounded-lg bg-muted px-3 py-2 font-mono text-xs">
        POST /api/public/classify  {`{ "sender": "...", "body": "..." }`}
      </code>
      <p className="mt-3 text-xs text-muted-foreground">
        Apple restricts inbox access, so rich scoring lives in the companion app while the extension
        maps the risk score to Apple buckets (none / promotion / transaction / junk).
      </p>
    </section>
  );
}
