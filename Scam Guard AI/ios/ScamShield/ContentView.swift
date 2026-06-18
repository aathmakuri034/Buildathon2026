import SwiftUI

struct ContentView: View {
    @State private var sender = "USPS-Info"
    @State private var body = "USPS: your package is held due to an unpaid fee. Pay now: http://usps-redelivery.top/track"
    @State private var result: ClassifyResult?
    @State private var loading = false
    @State private var errorText: String?

    private let samples: [(String, String)] = [
        ("MyBank", "Your verification code is 481920. It expires in 10 minutes. Do not share it."),
        ("PRIZE-DEPT", "Congratulations! You won a free iPhone 15. Claim now: tinyurl.com/claim-now"),
        ("Аpple", "Your Аpple ID was used to sign in. Review: http://аpple-id.com/verify")
    ]

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("Test a message").font(.title2.bold())

                    LabeledField(title: "Sender", text: $sender)
                    VStack(alignment: .leading) {
                        Text("Message").font(.caption).foregroundStyle(.secondary)
                        TextEditor(text: $body)
                            .frame(height: 120)
                            .padding(8)
                            .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 10))
                    }

                    HStack {
                        ForEach(samples.indices, id: \.self) { i in
                            Button("Sample \(i + 1)") {
                                sender = samples[i].0; body = samples[i].1
                            }
                            .buttonStyle(.bordered).controlSize(.small)
                        }
                    }

                    Button(action: analyze) {
                        HStack {
                            if loading { ProgressView() }
                            Text("Analyze")
                        }.frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(loading)

                    if let errorText { Text(errorText).foregroundStyle(.orange).font(.footnote) }
                    if let result { ResultView(result: result) }
                }
                .padding()
            }
            .navigationTitle("Scam Shield")
        }
    }

    private func analyze() {
        loading = true; errorText = nil
        Task {
            do { result = try await Classifier.classify(sender: sender, body: body) }
            catch { errorText = "Could not reach the classifier. Check your connection." }
            loading = false
        }
    }
}

struct LabeledField: View {
    let title: String
    @Binding var text: String
    var body: some View {
        VStack(alignment: .leading) {
            Text(title).font(.caption).foregroundStyle(.secondary)
            TextField(title, text: $text)
                .textInputAutocapitalization(.never)
                .padding(10)
                .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 10))
        }
    }
}

struct ResultView: View {
    let result: ClassifyResult

    private var color: Color {
        switch result.action {
        case .allow: return .green
        case .flag: return .yellow
        case .quarantine: return .orange
        case .delete: return .red
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 16) {
                ZStack {
                    Circle().stroke(.quaternary, lineWidth: 10)
                    Circle()
                        .trim(from: 0, to: CGFloat(result.riskScore) / 100)
                        .stroke(color, style: .init(lineWidth: 10, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                    Text("\(result.riskScore)").font(.title.monospacedDigit().bold())
                }
                .frame(width: 88, height: 88)

                VStack(alignment: .leading, spacing: 6) {
                    Text(result.action.rawValue.capitalized)
                        .font(.headline).foregroundStyle(color)
                    Text(result.category.rawValue.replacingOccurrences(of: "_", with: " ").capitalized)
                        .font(.subheadline).foregroundStyle(.secondary)
                    Text("Apple bucket: \(result.appleBucket.rawValue)")
                        .font(.caption2).foregroundStyle(.tertiary)
                }
            }

            Text(result.rationale).font(.callout)

            ForEach(result.signals.filter { $0.hit }) { s in
                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        Text(s.label).font(.subheadline.weight(.medium))
                        Spacer()
                        Text("+\(s.points)").font(.caption.monospacedDigit()).foregroundStyle(.secondary)
                    }
                    if !s.evidence.isEmpty {
                        Text(s.evidence.joined(separator: " · "))
                            .font(.caption).foregroundStyle(.secondary)
                    }
                }
                .padding(10)
                .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 8))
            }
        }
        .padding()
        .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 16))
    }
}
