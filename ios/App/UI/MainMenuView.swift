import AppKitUI
import SwiftUI

/// Hazard-field menu (DESIGN.md): drifting hazards, the headline wordmark upper left, compact secondary row, primary Play.
struct MainMenuView: View {
    private static let backdrop = HazardCrossing.field(15, speed: 0.04)
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text("Evade")
                    .font(Theme.headline)
                    .foregroundStyle(theme.ink)
                Spacer()
                NavigationLink {
                    ShopView()
                } label: {
                    HStack(spacing: Space.gutter) {
                        DiamondMark(size: 14)
                        Text("\(model.balance)").font(Theme.title.monospacedDigit()).foregroundStyle(Theme.accentText)
                    }
                    .frame(minWidth: 44, minHeight: 44)
                }
                .accessibilityLabel("\(model.balance) diamonds, shop")
                .accessibilityIdentifier("menu.balance")
            }
            if model.bestScore > 0 {
                Text("Best \(model.bestScore)")
                    .font(Theme.title)
                    .foregroundStyle(Theme.accentText)
                    .accessibilityIdentifier("menu.best")
            }
            Spacer(minLength: Space.section)
            NavigationLink {
                PlayView()
            } label: {
                Text("Play")
            }
            .buttonStyle(.primary)
            .accessibilityIdentifier("menu.play")
            ViewThatFits {
                HStack(spacing: 0) { secondary }
                VStack(alignment: .leading, spacing: 0) { secondary }
            }
            .padding(.top, Space.small)
        }
        .frame(maxWidth: Space.content, alignment: .leading)
        .padding(.horizontal, Space.margin)
        .padding(.vertical, Space.item)
        .frame(maxWidth: .infinity)
        .background {
            HazardField(crossings: Self.backdrop, radius: 16, opacity: 0.22)
                .background(theme.background)
                .ignoresSafeArea()
        }
        .toolbar(.hidden, for: .navigationBar)
        .trackScreen("MainMenu", class: "MainMenuView")
    }

    @ViewBuilder private var secondary: some View {
        link("Shop", id: "menu.shop") { ShopView() }
        link("High scores", id: "menu.scores") { HighScoresView() }
        link("How to play", id: "menu.instructions") { InstructionsView() }
        link("Settings", id: "menu.settings") { SettingsView() }
    }

    private func link(_ title: String, id: String, destination: @escaping () -> some View) -> some View {
        NavigationLink(destination: destination) {
            Text(title)
                .font(Theme.link)
                .foregroundStyle(theme.ink)
                .frame(maxWidth: .infinity, minHeight: 44)
        }
        .accessibilityIdentifier(id)
    }
}
