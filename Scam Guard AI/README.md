# SMS Scam Shield

AI-powered system that reads incoming text messages, categorizes them, and
assigns a transparent **risk score (0–100)** based on known scam techniques —
suspicious links, urgency language, brand impersonation, financial/credential
asks, prize bait, sender anomalies and unicode obfuscation — then recommends an
action: **allow, flag, quarantine, or delete**.

Ships as a **web demo dashboard** (this app) **and a native iOS app** (`ios/`).

## How scoring works
1. **Rules engine** (`src/lib/scoring/`, pure TypeScript — ~70% of signal,
   fully explainable). Each detector emits points + matched evidence.
2. **Lovable AI (Gemini Flash)** runs server-side for novel/obfuscated cases and
   a plain-language rationale.
3. **Merge**: the more cautious of rules vs AI wins; both are surfaced.

```
risk = clamp(sum(rule.points), 0, 100)
```

| Score | Action | Apple bucket (iOS) |
|------|--------|--------------------|
| 0–30 | allow | none |
| 31–60 | flag | promotion |
| 61–85 | quarantine | junk |
| 86–100 | delete (with undo) | junk |

A bare one-time passcode with **no link and no call-to-action** stays low-risk;
the same OTP wording **plus** a "secure your account" link is treated as a fake
OTP phishing attempt (see the Edge Cases tab).

## Why not Ollama?
Ollama's models are free but it has **no iOS runtime** and needs a always-on
host + tunnel — high setup, latency, fragility. We use **rules + Lovable AI**
online (zero setup) and **Apple Core ML** for the on-device offline path.

## Project layout
- `src/lib/scoring/` — shared engine: `rules.ts`, `aggregate.ts`, `types.ts`, `seed.ts`
- `src/lib/classify.functions.ts` — AI layer + `classifySms` server fn
- `src/routes/api/public/classify.ts` — public endpoint (web + iOS share it)
- `src/routes/index.tsx` — dashboard (Inbox / Simulate / Edge cases)
- `tests/scoring.test.ts` — seed-driven tests (`bun run test`)
- `ios/` — SwiftUI app + SMS Filter Extension (see `ios/README.md`)

## Tests
```
bun run test
```
