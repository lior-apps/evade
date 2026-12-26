import AppKitUI
import SwiftUI

/// Your best run as the hero, then each run against it. A wide window draws the top three as a podium and gives it the
/// height the list leaves.
struct HighScoresView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme
    @Environment(\.dynamicTypeSize) private var typeSize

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
        GeometryReader { geo in
            let layout = ScreenLayout(geo.size, typeSize)
            switch layout {
            case .column:
                ScrollView {
                    VStack(alignment: .leading, spacing: 0) {
                        if let best = scores.first {
                            hero(best)
                            rows(scores).padding(.top, Space.small)
                        } else {
                            podium(scores).aspectRatio(Art.banner, contentMode: .fit)
                            noRuns.padding(.top, Space.item)
                        }
                    }
                    .padding(.top, Space.underBar)
                    .padding(.bottom, Space.section)
                    .screenColumn()
                    .frame(minHeight: geo.size.height, alignment: scores.isEmpty ? .center : .top)
                }
            case .stacked, .side:
                WidePage(height: geo.size.height) {
                    // A short list goes under the podium in landscape too: beside it, it would leave half a column empty.
                    if layout == .side, scores.isEmpty || scores.count > 6 {
                        HStack(alignment: scores.isEmpty ? .center : .top, spacing: Space.wide) {
                            stage(scores)
                            wideContent(scores, rowHeight: 96).frame(width: Space.aside)
                        }
                    } else {
                        VStack(spacing: Space.item) {
                            stage(scores)
                            wideContent(scores, rowHeight: nil)
                        }
                    }
                }
            }
        }
        .foregroundStyle(theme.ink)
        .background(theme.background.ignoresSafeArea())
        .safeAreaInset(edge: .bottom) {
            if gameCenter.isAuthenticated {
                Button { gameCenter.showLeaderboard() } label: {
                    Label("Game Center leaderboard", systemImage: "chart.bar")
                }
                .buttonStyle(.secondary)
                .screenColumn()
                .padding(.bottom, Space.small)
                .background(theme.background)
                .accessibilityLabel("View Game Center leaderboard")
                .accessibilityIdentifier("scores.leaderboard")
            }
        }
        .navigationTitle("High scores")
        .navigationBarTitleDisplayMode(.inline)
        .trackScreen("HighScores", class: "HighScoresView")
    }

    private func rows(_ scores: [HighscoreEntry], maxHeight: CGFloat? = nil) -> some View {
        ForEach(Array(scores.enumerated().dropFirst()), id: \.offset) { index, entry in
            row(index: index, entry: entry, best: scores[0].score, maxHeight: maxHeight)
        }
    }

    private func wideContent(_ scores: [HighscoreEntry], rowHeight: CGFloat?) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            if scores.isEmpty { noRuns } else { rows(scores, maxHeight: rowHeight) }
        }
    }

    private func podium(_ scores: [HighscoreEntry], alignment: Alignment = .bottom) -> Podium {
        Podium(scores: scores.map(\.score), skin: PlayfieldSkin(model.data.commerce.equipped), alignment: alignment)
    }

    /// The podium panel: the best run in its free corner, the steps on the other side.
    @ViewBuilder
    private func stage(_ scores: [HighscoreEntry]) -> some View {
        let panel = podium(scores, alignment: scores.isEmpty ? .bottom : .bottomTrailing)
            .frame(minHeight: 320, maxHeight: .infinity)
        if let best = scores.first {
            panel
                .overlay(alignment: .topLeading) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text("Your best").displayLabel().opacity(0.75)
                        Text("\(best.score)")
                            .font(Theme.hero)
                            .foregroundStyle(Theme.accent)
                            .lineLimit(1)
                            .minimumScaleFactor(0.5)
                            .frame(maxWidth: 270, alignment: .leading)
                        Text(Self.when(best.date)).font(.subheadline).opacity(0.75)
                    }
                    .foregroundStyle(Theme.bone)
                    .padding(Space.margin)
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("Best score \(best.score), \(Self.when(best.date))")
                .accessibilityIdentifier("scores.row.0")
        } else {
            panel
        }
    }

    private func hero(_ best: HighscoreEntry) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            GroupLabel("Your best")
            Text("\(best.score)")
                .font(Theme.hero)
                .foregroundStyle(Theme.accentText)
                .minimumScaleFactor(0.5)
                .lineLimit(1)
            Text(Self.when(best.date))
                .font(.subheadline)
                .foregroundStyle(theme.inkSecondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(Space.item)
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

    private func row(index: Int, entry: HighscoreEntry, best: Int64, maxHeight: CGFloat? = nil) -> some View {
        HStack(spacing: Space.item) {
            Text(String(format: "%02d", index + 1))
                .displayLabel()
                .foregroundStyle(theme.inkSecondary)
                .frame(minWidth: 28, alignment: .leading)
            VStack(spacing: Space.gutter) {
                HStack(alignment: .firstTextBaseline) {
                    Text("\(entry.score)").font(Theme.title)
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
        .frame(minHeight: 56, maxHeight: maxHeight)
        .overlay(alignment: .bottom) { Rectangle().fill(theme.ink.opacity(0.08)).frame(height: 1) }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Rank \(index + 1), \(entry.score), \(Self.when(entry.date))")
        .accessibilityIdentifier("scores.row.\(index)")
    }

    private var noRuns: some View {
        VStack(alignment: .leading, spacing: Space.item) {
            Text("NO RUNS YET")
                .font(Theme.headline)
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
