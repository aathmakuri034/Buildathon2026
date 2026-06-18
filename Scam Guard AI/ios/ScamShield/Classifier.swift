import Foundation

/// Calls the shared Lovable backend so the iOS app and the web demo use the
/// exact same scoring engine. The endpoint is public (no auth) and stores no PII.
enum Classifier {
    // Stable published URL — immutable across project renames.
    static let endpoint = URL(string: "https://project--d82901c6-ce61-4213-97a1-31a95a873d12.lovable.app/api/public/classify")!

    static func classify(sender: String, body: String) async throws -> ClassifyResult {
        var req = URLRequest(url: endpoint)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(ClassifyRequest(sender: sender, body: body))
        req.timeoutInterval = 12

        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw URLError(.badServerResponse)
        }
        return try JSONDecoder().decode(ClassifyResult.self, from: data)
    }
}
