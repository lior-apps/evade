import AppKitUI
import SwiftUI

struct HighScoresView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme

    private let gameCenter = GameCenter.shared

    private static let display: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateStyle = .medium
        formatter.timeStyle = .short
        return formatter
    }()

    private static let parse: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter
    }()

    private static let parseBasic = ISO8601DateFormatter()

    var body: some View {
        List {
            if gameCenter.isAuthenticated {
                Button("Leaderboard") { gameCenter.showLeaderboard() }
                    .accessibilityLabel("View Game Center leaderboard")
                    .accessibilityIdentifier("scores.leaderboard")
            }

            if model.highscores.isEmpty {
                Text("No scores yet. Play a run.")
                    .foregroundStyle(theme.inkSecondary)
            } else {
                ForEach(Array(model.highscores.enumerated()), id: \.offset) { index, entry in
                    HStack {
                        Text("\(index + 1).")
                            .foregroundStyle(theme.inkSecondary)
                            .frame(width: 28, alignment: .leading)
                        Text("\(entry.score)")
                            .font(.headline)
                        Spacer()
                        Text(Self.format(entry.date))
                            .font(.caption)
                            .foregroundStyle(theme.inkSecondary)
                    }
                    .accessibilityIdentifier("scores.row.\(index)")
                }
            }
        }
        .listStyle(.insetGrouped)
        .scrollContentBackground(.hidden)
        .background(theme.background)
        .navigationTitle("High scores")
        .navigationBarTitleDisplayMode(.inline)
        .trackScreen("HighScores", class: "HighScoresView")
    }

    private static func format(_ raw: String) -> String {
        if let date = parse.date(from: raw) ?? parseBasic.date(from: raw) {
            return display.string(from: date)
        }
        return raw
    }
}
