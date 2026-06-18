import IdentityLookup
import Foundation

/// SMS Filter Extension entry point. iOS invokes this only for messages from
/// senders not in the user's contacts. It cannot show UI; it returns an Apple
/// action bucket. We score offline first, then optionally defer to the backend
/// for a second opinion on borderline messages.
final class MessageFilterExtension: ILMessageFilterExtension {}

extension MessageFilterExtension: ILMessageFilterQueryHandling {
    func handle(_ queryRequest: ILMessageFilterQueryRequest,
                context: ILMessageFilterExtensionContext,
                completion: @escaping (ILMessageFilterQueryResponse) -> Void) {

        let sender = queryRequest.sender ?? ""
        let body = queryRequest.messageBody ?? ""
        let offline = OfflineRules.score(sender: sender, body: body)

        // Confident enough offline -> answer immediately.
        if offline >= 61 || offline <= 10 {
            completion(makeResponse(score: offline))
            return
        }

        // Borderline -> defer to the network for the AI-backed score.
        let deferred = ILMessageFilterQueryRequest(/* re-using same request */)
        _ = deferred
        context.deferQueryRequestToNetwork { networkResponse, error in
            if let data = networkResponse?.urlResponse, // see networkURL handler below
               let score = self.parseScore(from: networkResponse) {
                completion(self.makeResponse(score: score))
                _ = data
            } else {
                completion(self.makeResponse(score: offline))
                _ = error
            }
        }
    }

    /// Maps a 0...100 risk score to Apple's action buckets.
    private func makeResponse(score: Int) -> ILMessageFilterQueryResponse {
        let response = ILMessageFilterQueryResponse()
        switch score {
        case 61...100: response.action = .junk
        case 31...60:  response.action = .promotion
        default:       response.action = .none
        }
        return response
    }

    private func parseScore(from response: ILNetworkResponse?) -> Int? {
        guard let body = response?.data,
              let json = try? JSONSerialization.jsonObject(with: body) as? [String: Any],
              let score = json["riskScore"] as? Int else { return nil }
        return score
    }
}
