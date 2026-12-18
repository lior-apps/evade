import AppKitUI
import SwiftUI

/// Hazard-field menu (DESIGN.md): drifting hazards, 64 pt title upper left, compact secondary row, 72 pt Play.
struct MainMenuView: View {
    private static let backdrop = HazardCrossing.field(15, speed: 0.04)
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text("Evade")
                    .font(theme.display(.largeTitle, size: 64))
                    .foregroundStyle(theme.ink)
                Spacer()
                NavigationLink {
                    ShopView()
                } label: {
                    Label("\(model.balance)", systemImage: "diamond.fill")
                        .font(.headline.monospacedDigit())
                        .foregroundStyle(Theme.accent)
                        .frame(minWidth: 44, minHeight: 44)
                }
                .accessibilityLabel("\(model.balance) diamonds, shop")
                .accessibilityIdentifier("menu.balance")
            }
            if model.bestScore > 0 {
                Text("Best \(model.bestScore)")
                    .font(theme.display(.title3, size: 22))
                    .foregroundStyle(Theme.accent)
                    .accessibilityIdentifier("menu.best")
            }
            Spacer(minLength: 24)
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
            .padding(.top, 8)
        }
        .padding(.horizontal, 24)
        .padding(.vertical, 16)
        .background { HazardField(crossings: Self.backdrop, radius: 16, opacity: 0.22).ignoresSafeArea() }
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
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(theme.ink)
                .frame(maxWidth: .infinity, minHeight: 44)
        }
        .accessibilityIdentifier(id)
    }
}
