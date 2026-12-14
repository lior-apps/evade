import SwiftUI

struct HighScoresView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme

    var body: some View {
        List {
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
                        Text(entry.date)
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
}
