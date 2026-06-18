# Scam Shield — iOS app (Part X)

Native SwiftUI companion app + SMS Filter Extension. Both reuse the **same**
scoring engine as the web demo by calling the shared backend endpoint:

```
POST https://project--d82901c6-ce61-4213-97a1-31a95a873d12.lovable.app/api/public/classify
Content-Type: application/json
{ "sender": "USPS-Info", "body": "your package is held ..." }
```

Response is the `ClassifyResult` shape (see `ScamShield/Models.swift`).

## Why this architecture
Apple does **not** let apps read the SMS inbox. The only hook is an
`ILMessageFilterExtension`, which:
- fires **only for unknown senders** (not in Contacts),
- **cannot show UI**, and
- can only return an action bucket: `.none` / `.promotion` / `.transaction` / `.junk`.

So: the **extension** silently filters real incoming texts (offline rules +
optional network defer), and the **companion app** carries the rich
"paste / simulate → full breakdown" experience.

## Scoring (shared with the web app)
Weighted rules ensemble → `riskScore` clamped 0–100.

| Score | Action | Apple bucket |
|------|--------|--------------|
| 0–30 | allow | none |
| 31–60 | flag | promotion |
| 61–85 | quarantine | junk |
| 86–100 | delete (with undo) | junk |

Rule weights live in `src/lib/scoring/rules.ts` (web) and are mirrored in
`ScamShieldFilter/OfflineRules.swift` (on-device). Online, the backend also runs
**Lovable AI (Gemini Flash)** and takes the more cautious of rules vs AI.

## Build steps (Xcode)

### X1 — Project + targets
1. Xcode → New → App → **ScamShield** (SwiftUI, iOS 16+).
2. Add files from `ScamShield/` (`ScamShieldApp.swift`, `ContentView.swift`,
   `Classifier.swift`, `Models.swift`).
3. File → New → Target → **SMS Filter Extension** → name `ScamShieldFilter`.
4. Replace the generated extension file with
   `ScamShieldFilter/MessageFilterExtension.swift` and add `OfflineRules.swift`.

### X2 — App
Run on a real device or simulator. The "Test a message" screen calls the
backend and renders the gauge, verdict, AI rationale and per-signal breakdown.
Add an onboarding note: **Settings → Messages → Unknown & Spam → enable ScamShield.**

### X3 — Filter extension network defer
Add to the **extension target's** `Info.plist`:

```xml
<key>NSExtension</key>
<dict>
  <key>NSExtensionPointIdentifier</key>
  <string>com.apple.identitylookup.message-filter</string>
  <key>NSExtensionPrincipalClass</key>
  <string>$(PRODUCT_MODULE_NAME).MessageFilterExtension</string>
  <key>ILMessageFilterExtensionNetworkURL</key>
  <string>https://project--d82901c6-ce61-4213-97a1-31a95a873d12.lovable.app/api/public/classify</string>
</dict>
```

Add the **Allowed Network URL** capability and the
`com.apple.developer.sms-filter-network` entitlement in Signing & Capabilities.

### X4 — Core ML offline model (optional, fully offline path)
1. Open **Create ML** → **Text Classifier**.
2. Import a CSV `text,label` built from the UCI SMS Spam dataset + a smishing
   set (label `scam` / `ok`). Train (~minutes).
3. Export `ScamSMS.mlmodel`, drag into the extension target, and blend its
   probability into `OfflineRules.score` (e.g. `+40 * pScam`).

### X5 — Device test
Extensions only filter live SMS on a **real iPhone**. Text the device from an
unknown number and confirm junk/promotion routing. Verify edge cases (homoglyph,
punycode, fake OTP, link-free gift-card asks) via the app's Test screen.

## Files
```
ios/
  ScamShield/                 # SwiftUI app
    ScamShieldApp.swift
    ContentView.swift         # composer + gauge + signal breakdown
    Classifier.swift          # URLSession -> /api/public/classify
    Models.swift              # Codable mirror of ClassifyResult
  ScamShieldFilter/           # SMS Filter Extension
    MessageFilterExtension.swift
    OfflineRules.swift        # on-device rules mirror
```
