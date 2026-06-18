# SMS Scam Shield — 6-Hour Plan (native iOS required)

The Swift app is the deliverable. Lovable can't compile Swift, so work splits into:
- **Part L (I build in Lovable now):** the shared TS scoring engine + a `/api/public/classify` API + a web "scoring demo" dashboard.
- **Part X (you build in Xcode, fully spec'd):** SwiftUI app + `ILMessageFilterExtension` + Core ML model.

Both call the **same** backend, so the engine is written once.

---

## Model decision (why not Ollama, what instead)
**Skip Ollama.** The models are free, but Ollama has no iOS runtime — it can't run on an iPhone. You'd have to keep a laptop/VPS running `ollama serve` with a public tunnel; it adds hosting, latency, and breaks when the machine sleeps. Only worth it if "fully local on my own hardware, no cloud" is mandatory.

**Use this hybrid instead (easy + minimal):**
1. **Rules engine** (pure TS, ~70% of signal, fully explainable) — URL risk (shorteners, raw IP, punycode/homoglyph, display-vs-href mismatch, bad TLDs), urgency lexicon, impersonation (bank/USPS/IRS/Apple/Amazon + link), sender anomalies, OTP/gift-card asks. Emits per-signal sub-scores + matched evidence.
2. **Cloud AI → Lovable AI Gateway `google/gemini-3-flash-preview`** — zero setup (key already provisioned), strict JSON structured output, catches novel/obfuscated scams + gives great rationale for the demo.
3. **On-device AI → Apple Core ML (Create ML)** — free, offline, no server; used inside the iOS filter extension. Train in ~15 min by dragging a labeled CSV into Create ML (`MLTextClassifier`), or convert a fine-tuned DistilBERT/TinyBERT SMS-spam model.

**Production recommendation:** rules + Gemini Flash online, Core ML as offline fallback.

**Scoring:** weighted ensemble → `risk` clamped 0–100. Thresholds: **0–30 allow, 31–60 flag, 61–85 quarantine, 86–100 recommend delete** (recommended w/ undo, never silent). Apple-bucket map: junk≥61, promotion 31–60, transaction=legit OTP.

---

## iOS reality (design around this)
Apple blocks reading the SMS inbox. The only hook is an **SMS Filter Extension** (`ILMessageFilterExtension`), fired for **unknown senders only**, returning only Apple buckets (`.promotion/.transaction/.junk/.none`). It can run offline (Core ML/rules) or defer to your backend via `deferQueryRequest`. So rich scoring + explanation live in the **companion app** (paste/simulate → full breakdown); the extension does silent real-inbox filtering.

---

## Part L — key dev tasks (Lovable, I build these)

**Task L1 — Shared scoring engine** (`src/lib/scoring/`)
- `rules.ts`: each rule = `(msg) => { id, weight, hit, evidence }`. URL, urgency, impersonation, sender, ask-type detectors.
- `aggregate.ts`: weighted sum → clamp 0–100, pick category + action via thresholds.
- `types.ts`: `ClassifyResult { category, riskScore, action, signals[], rationale }`.
- `seed.ts`: ~20 labeled messages incl. edge cases (doubles as test fixtures).

**Task L2 — Tests** — vitest over `seed.ts` asserting category/action bands.

**Task L3 — Classify API** — `POST /api/public/classify` server route. Zod-validate `{sender, body, receivedAt}` + secret header. Run rules + Gemini Flash (`generateText` + `Output.object`), merge (more cautious wins), return typed result. Handle 429/402 → rules-only fallback. This is the single endpoint both Swift targets call.

**Task L4 — Web demo dashboard** — inbox list w/ risk badges + action chips; detail view w/ animated risk gauge, **per-signal score bars w/ highlighted matched evidence**, AI rationale, action buttons (Delete/Quarantine/Flag/Allow + undo); "Simulate incoming SMS" composer; **Edge Cases tab** (homoglyph URLs, real vs fake OTP, unicode obfuscation, link-free social engineering, shortened URLs, mixed-language). PWA manifest + apple-touch-icon.

---

## Part X — key dev tasks (Xcode, you build these — how-to)

**Task X1 — Project + targets**
1. New Xcode App `ScamShield` (SwiftUI).
2. File → New → Target → **SMS Filter Extension** → `ScamShieldFilter`. This adds the extension target + entitlement.

**Task X2 — SwiftUI app ("Test a message")**
- `ContentView`: TextEditor for sender+body, sample buttons, "Analyze".
- `Classifier.swift`: `URLSession` POST to `https://project--<id>.lovable.app/api/public/classify` with secret header; decode `ClassifyResult` (mirror the TS type).
- Render gauge + signal bars + rationale + recommended action. Onboarding screen: "Settings → Messages → Unknown & Spam → enable ScamShield."

**Task X3 — Filter extension** (`MessageFilterExtension.swift`)
- Implement `handle(_ queryRequest: ILMessageFilterQueryRequest, context:completion:)`.
- Offline: run embedded rules + `ScamSMS.mlmodel` → return `ILMessageFilterQueryResponse` with `action` (`.junk/.promotion/.transaction/.none`).
- Online (optional): `context.deferQueryRequest` → POST to `/classify` → map `riskScore`→action in the network handler.
- `Info.plist`: set `ILMessageFilterExtensionNetworkURL`; declare capabilities.

**Task X4 — Core ML model**
1. Open **Create ML** → Text Classifier.
2. Feed UCI SMS Spam + a smishing CSV (`text,label` with `scam/ok`).
3. Train (~minutes) → export `ScamSMS.mlmodel` → drag into both targets → call via generated Swift class.

**Task X5 — Device test**
- Run on a real iPhone (extensions don't work in Simulator for live SMS). Text the phone from an unknown number → confirm filtering. Verify each edge case via the app's Test screen.

---

## Hour-by-hour
- **0–1:** L1 engine + L2 tests + seed dataset.
- **1–2:** L3 classify API (Gemini Flash + merge/fallback).
- **2–3:** L4 web dashboard + edge-cases tab + PWA.
- **3–4:** X1 project/targets + X2 SwiftUI test screen calling the API + onboarding.
- **4–5:** X3 filter extension + X4 Core ML train/embed + Info.plist wiring.
- **5–6:** X5 device test, edge-case verification, polish, README (scoring math, thresholds, Apple-bucket mapping, screenshots).

---

## Risks / notes
- Filter fires only for **unknown senders** and shows no rich UI — that's why the companion app carries the demo.
- Extension network calls must be fast and return Apple actions only; full rationale is stored, not shown inline.
- If "no cloud" becomes a hard rule, drop Gemini → rules + Core ML only (still no Ollama).

---

**On approval I build Part L** (scoring engine, `/api/public/classify`, web demo + PWA) and deliver **Part X as the spec above** — I can also paste the full Swift + Info.plist source in-chat for you to drop into Xcode.