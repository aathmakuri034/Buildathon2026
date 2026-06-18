import Foundation

/// Compact on-device mirror of the TypeScript rules engine. Runs offline inside
/// the SMS filter extension so unknown-sender messages can be scored without a
/// network round-trip. Keep weights in sync with src/lib/scoring/rules.ts.
enum OfflineRules {
    static let shorteners = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "rb.gy", "cutt.ly", "t.ly"]
    static let suspiciousTLDs = [".xyz", ".top", ".click", ".zip", ".mov", ".tk", ".ml", ".ga", ".cf", ".gq", ".icu", ".buzz", ".info"]
    static let urgency = ["urgent", "immediately", "act now", "suspend", "locked", "verify now", "final notice", "expires today", "avoid penalty"]
    static let brands = ["paypal", "apple", "icloud", "amazon", "netflix", "irs", "usps", "fedex", "ups", "dhl", "bank of america", "chase", "coinbase", "microsoft", "venmo", "zelle"]
    static let financial = ["gift card", "bitcoin", "wire transfer", "western union", "bank details", "routing number", "card number", "cvv", "ssn", "processing fee", "customs fee"]
    static let prize = ["you won", "congratulations", "winner", "claim your prize", "free iphone", "lottery", "voucher"]

    /// Returns a risk score 0...100.
    static func score(sender: String, body: String) -> Int {
        let text = (sender + " " + body).lowercased()
        let hasLink = body.range(of: #"(https?://|www\.|[a-z0-9-]+\.[a-z]{2,})"#, options: .regularExpression) != nil
        var s = 0

        if hasLink { s += 6 }
        if shorteners.contains(where: text.contains) { s += 26 }
        if body.range(of: #"https?://(\d{1,3}\.){3}\d{1,3}"#, options: .regularExpression) != nil { s += 38 }
        if text.contains("xn--") { s += 44 }
        if suspiciousTLDs.contains(where: text.contains) { s += 26 }
        if urgency.contains(where: text.contains) { s += 18 }
        if brands.contains(where: text.contains) { s += hasLink ? 30 : 10 }
        if financial.contains(where: text.contains) { s += 38 }
        if prize.contains(where: text.contains) { s += 30 }
        // Mixed-script homoglyph heuristic.
        if body.unicodeScalars.contains(where: { (0x0400...0x04FF).contains($0.value) }) && body.range(of: "[a-z]", options: .regularExpression) != nil {
            s += 30
        }
        return min(100, s)
    }
}
