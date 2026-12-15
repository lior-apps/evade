import AppKitUI
import SwiftUI

struct MainMenuView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme

    var body: some View {
        VStack(spacing: 20) {
            HStack {
                Text("Evade")
                    .font(theme.display(.largeTitle, size: 48))
                    .foregroundStyle(theme.ink)
                Spacer()
                NavigationLink {
                    ShopView()
                } label: {
                    Label("\(model.balance)", systemImage: "diamond.fill")
                        .font(.headline)
                        .foregroundStyle(Theme.accent)
                }
                .accessibilityIdentifier("menu.balance")
            }
            .padding(.horizontal)

            if model.bestScore > 0 {
                Text("Best \(model.bestScore)")
                    .font(.subheadline)
                    .foregroundStyle(theme.inkSecondary)
                    .accessibilityIdentifier("menu.best")
            }

            Spacer(minLength: 0)

            RoundedRectangle(cornerRadius: 4)
                .stroke(theme.ink.opacity(0.35), lineWidth: 2)
                .background(theme.surface.opacity(0.4))
                .overlay {
                    Text("Dodge the hazards")
                        .font(.subheadline)
                        .foregroundStyle(theme.inkSecondary)
                }
                .frame(maxHeight: 220)
                .padding(.horizontal)

            Spacer(minLength: 0)

            VStack(spacing: 12) {
                NavigationLink("Play") { PlayView() }
                    .buttonStyle(.borderedProminent)
                    .tint(Theme.accent)
                    .foregroundStyle(Theme.onAccent)
                    .font(.headline)
                    .frame(maxWidth: .infinity, minHeight: 56)
                    .accessibilityIdentifier("menu.play")

                HStack(spacing: 12) {
                    NavigationLink("Shop") { ShopView() }
                        .accessibilityIdentifier("menu.shop")
                    NavigationLink("High scores") { HighScoresView() }
                        .accessibilityIdentifier("menu.scores")
                }
                .buttonStyle(.bordered)

                HStack(spacing: 12) {
                    NavigationLink("How to play") { InstructionsView() }
                        .accessibilityIdentifier("menu.instructions")
                    NavigationLink("Settings") { SettingsView() }
                        .accessibilityIdentifier("menu.settings")
                }
                .buttonStyle(.bordered)
            }
            .padding(.horizontal)
            .padding(.bottom, 24)
        }
        .background(theme.background.ignoresSafeArea())
        .toolbar(.hidden, for: .navigationBar)
        .trackScreen("MainMenu", class: "MainMenuView")
    }
}
