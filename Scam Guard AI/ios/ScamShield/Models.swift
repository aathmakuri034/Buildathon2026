import Foundation

// Mirrors the TypeScript ClassifyResult from the Lovable backend.

enum RiskAction: String, Codable { case allow, flag, quarantine, delete }

enum RiskCategory: String, Codable {
    case legitimate, promotion, spam, smishing
    case phishing, impersonation
    case financial_scam, prize_scam
}

enum AppleBucket: String, Codable { case none, promotion, transaction, junk }

struct Signal: Codable, Identifiable {
    let id: String
    let label: String
    let points: Int
    let hit: Bool
    let evidence: [String]
    let category: RiskCategory
}

struct ClassifyResult: Codable {
    let riskScore: Int
    let category: RiskCategory
    let action: RiskAction
    let signals: [Signal]
    let rationale: String
    let engine: String
    let appleBucket: AppleBucket
}

struct ClassifyRequest: Codable {
    let sender: String
    let body: String
}
