import AppKitUI
import SwiftUI

/// Hazard-field menu (DESIGN.md): drifting hazards, the headline wordmark upper left, then a full-width stack at the
/// bottom: primary Play, and Shop, High scores, How to play and Settings as full-width secondary buttons under it.
struct MainMenuView: View {
    private static let backdrop = HazardCrossing.field(15, speed: 0.04)
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme

    var body: some View {
        // Landscape phones and large type: the column scrolls instead of clipping the stack.
        ViewThatFits(in: .vertical) {
            column
            ScrollView { column }
        }
        .frame(maxWidth: .infinity)
        .background {
            HazardField(crossings: Self.backdrop, radius: 16, opacity: 0.22)
                .background(theme.background)
                .ignoresSafeArea()
        }
        .toolbar(.hidden, for: .navigationBar)
        .trackScreen("MainMenu", class: "MainMenuView")
    }

    private var column: some View {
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
            VStack(spacing: Space.small) {
                NavigationLink {
                    PlayView()
                } label: {
                    Text("Play")
                }
                .buttonStyle(.primary)
                .accessibilityIdentifier("menu.play")
                link("Shop", id: "menu.shop") { ShopView() }
                link("High scores", id: "menu.scores") { HighScoresView() }
                link("How to play", id: "menu.instructions") { InstructionsView() }
                link("Settings", id: "menu.settings") { SettingsView() }
            }
        }
        .frame(maxWidth: Space.content, alignment: .leading)
        .padding(.horizontal, Space.margin)
        .padding(.vertical, Space.item)
        .frame(maxWidth: .infinity)
    }

    private func link(_ title: String, id: String, destination: @escaping () -> some View) -> some View {
        NavigationLink(destination: destination) {
            Text(title)
        }
        .buttonStyle(.secondary)
        // Ground fill: the drifting hazards pass behind the label, not through it.
        .background(theme.background)
        .accessibilityIdentifier(id)
    }
}
