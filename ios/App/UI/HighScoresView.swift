import AppKitUI
import SwiftUI

/// Your best run as the hero, then each run against it.
struct HighScoresView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme

    private let gameCenter = GameCenter.shared

    private static let parse: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter
    }()

    private static let parseBasic = ISO8601DateFormatter()
    private static let relative = RelativeDateTimeFormatter()

    var body: some View {
        let scores = model.highscores
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                if let best = scores.first {
                    hero(best)
                    ForEach(Array(scores.enumerated().dropFirst()), id: \.offset) { index, entry in
                        row(index: index, entry: entry, best: best.score)
                    }
                    .padding(.top, 4)
                } else {
                    empty
                }
            }
            .frame(maxWidth: 560, alignment: .leading)
            .padding(.horizontal, 24)
            .padding(.bottom, 24)
            .frame(maxWidth: .infinity)
        }
        .foregroundStyle(theme.ink)
        .background(theme.background.ignoresSafeArea())
        .safeAreaInset(edge: .bottom) {
            if gameCenter.isAuthenticated {
                Button { gameCenter.showLeaderboard() } label: {
                    Label("GAME CENTER LEADERBOARD", systemImage: "chart.bar")
                        .font(theme.display(.title3, size: 20))
                        .tracking(1)
                        .foregroundStyle(theme.ink)
                        .frame(maxWidth: .infinity, minHeight: 52)
                        .overlay { Rectangle().strokeBorder(theme.ink, lineWidth: 2) }
                }
                .buttonStyle(.plain)
                .padding(.horizontal, 24)
                .padding(.bottom, 8)
                .background(theme.background)
                .accessibilityLabel("View Game Center leaderboard")
                .accessibilityIdentifier("scores.leaderboard")
            }
        }
        .navigationTitle("High scores")
        .navigationBarTitleDisplayMode(.large)
        .trackScreen("HighScores", class: "HighScoresView")
    }

    private func hero(_ best: HighscoreEntry) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            GroupLabel("Your best")
            Text("\(best.score)")
                .font(theme.display(.largeTitle, size: 112))
                .foregroundStyle(Theme.accent)
                .minimumScaleFactor(0.5)
                .lineLimit(1)
            Text(Self.when(best.date))
                .font(.subheadline)
                .foregroundStyle(theme.inkSecondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 18)
        .padding(.vertical, 16)
        .background(alignment: .topTrailing) {
            HazardShape(name: "star")
                .fill(Theme.accent.opacity(0.12))
                .frame(width: 150, height: 150)
                .offset(x: 26, y: -18)
                .accessibilityHidden(true)
        }
        .background(Theme.surface)
        .clipped()
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Best score \(best.score), \(Self.when(best.date))")
        .accessibilityIdentifier("scores.row.0")
    }

    private func row(index: Int, entry: HighscoreEntry, best: Int64) -> some View {
        HStack(spacing: 14) {
            Text(String(format: "%02d", index + 1))
                .font(theme.display(.headline, size: 16))
                .foregroundStyle(theme.inkSecondary)
                .frame(width: 26, alignment: .leading)
            VStack(spacing: 6) {
                HStack(alignment: .firstTextBaseline) {
                    Text("\(entry.score)").font(theme.display(.title2, size: 26))
                    Spacer()
                    Text(Self.when(entry.date)).font(.footnote).foregroundStyle(theme.inkSecondary)
                }
                GeometryReader { proxy in
                    Rectangle()
                        .fill(theme.ink.opacity(index == 1 ? 0.9 : 0.4))
                        .frame(width: proxy.size.width * CGFloat(entry.score) / CGFloat(max(best, 1)))
                }
                .frame(height: 3)
                .background(theme.ink.opacity(0.08))
            }
        }
        .frame(minHeight: 56)
        .overlay(alignment: .bottom) { Rectangle().fill(theme.ink.opacity(0.08)).frame(height: 1) }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Rank \(index + 1), \(entry.score), \(Self.when(entry.date))")
        .accessibilityIdentifier("scores.row.\(index)")
    }

    private var empty: some View {
        VStack(alignment: .leading, spacing: 16) {
            LoadoutPreview(selection: model.data.commerce.equipped)
                .frame(height: 180)
            Text("NO RUNS YET")
                .font(theme.display(.title, size: 36))
            NavigationLink {
                PlayView()
            } label: {
                Text("Play")
            }
            .buttonStyle(.primary)
            .accessibilityIdentifier("scores.play")
        }
    }

    private static func when(_ raw: String) -> String {
        guard let date = parse.date(from: raw) ?? parseBasic.date(from: raw) else { return raw }
        return relative.localizedString(for: date, relativeTo: .now)
    }
}
