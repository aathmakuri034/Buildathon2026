# Buildathon2026

## Statement 5
Spam and scam SMS messages are getting smarter. Build an AI-powered system that reads incoming text messages, categorizes them, and assigns a risk score based on known scam techniques, urgency language, suspicious links, impersonation patterns, and more. Based on the score, the system should recommend or take action: delete, quarantine, or flag. Ship it as an iOS app, even if basic. The output should demonstrate how the scoring works and how it handles edge cases.

### Step 1: Build a rules engine
The backend intelligence driving the classification.
Comprised of components:
1. The scoring engine — `src/lib/scoring/`
`rules.ts` — 16 independent detectors, each returning a Signal with points, hit, and matched evidence. They cover: links/shorteners/raw-IP/punycode/suspicious-TLD, urgency language, brand impersonation, money/credential/OTP asks, prize bait, sender anomalies, and unicode-homoglyph/spacing obfuscation. Weights are context-aware — e.g. a brand mention is 10 pts alone but 32 pts with a link; a bare OTP with no link stays cheap (8 pts) so real 2FA codes aren't flagged.
`aggregate.ts` — sums signal points → riskScore (clamped 0–100), picks the dominant category, maps the score to an action (allow ≤30, flag ≤60, quarantine ≤85, delete above) via ACTION_BANDS, builds a plain-language rationale, and computes the Apple bucket (none/promotion/junk) for iOS. mergeWithAi() combines the deterministic result with the AI's — the more cautious score always wins, and the action escalates accordingly.
`types.ts` — the contract shared everywhere (and mirrored as Swift Codable structs).
`seed.ts` — labeled example messages incl. edge cases, used by both the UI and the test suite.
2. AI layer — `src/lib/classify.functions.ts`
classifyMessage() runs rules first, then (if useAi) calls Lovable AI Gateway (google/gemini-3-flash-preview) for a second opinion, parsing a strict JSON {riskScore, category, rationale}. Any gateway failure (rate-limit/credits/parse) silently falls back to rules-only. Exposed as a TanStack server function (classifySms) for the web UI.

3. Public API — `src/routes/api/public/classify.ts`
`POST /api/public/classify` — Zod-validated, CORS-enabled, returns the full result inline (no storage, no PII). This is the endpoint the iOS extension defers to.

4. Web demo — `src/routes/index.tsx`
Three tabs: _Inbox_ (seed messages scored instantly client-side, with an "enhance with AI" button per message), _Simulate_ (paste any sender/body → live breakdown), _Edge cases_ (the tricky homoglyph/punycode/spaced-text examples). MessageDetail / RiskGauge / SignalBreakdown render the gauge and per-signal score bars.

#### How to Run
Navigate to the root of the project

```powershell
npm install -g bun
bun install
bun run test # Runs the test suite against the app and returns results in the CLI
bun run dev # Whips up a local server and web UI to interact with the test suite and additionally test manually
```

### Step 2: Connect Rules Engine to Swift App
