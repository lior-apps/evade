import AppKitUI
import SwiftUI

/// Hazard-field menu (DESIGN.md): drifting hazards, 64 pt title upper left, compact secondary row, 72 pt Play.
struct MainMenuView: View {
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
                    .font(theme.display(.title, size: 32))
                    .foregroundStyle(Theme.onAccent)
                    .frame(maxWidth: .infinity, minHeight: 72)
                    .background(Theme.accent)
            }
            .buttonStyle(.plain)
            .accessibilityIdentifier("menu.play")
            // Both steps explain the run that Play starts.
            .tutorialTip(0)
            .tutorialTip(1)
            ViewThatFits {
                HStack(spacing: 0) { secondary }
                VStack(alignment: .leading, spacing: 0) { secondary }
            }
            .padding(.top, 8)
        }
        .padding(.horizontal, 24)
        .padding(.vertical, 16)
        .background { HazardDrift().ignoresSafeArea() }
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

/// The equipped hazards drifting down behind the menu; still under Reduce Motion.
private struct HazardDrift: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private static let shapes = ["triangle", "square", "diamond", "hexagon", "star"].flatMap { [$0, $0, $0] }

    var body: some View {
        let skin = PlayfieldSkin(model.data.commerce.equipped)
        TimelineView(.animation(paused: reduceMotion)) { context in
            Canvas { ctx, size in
                let time = reduceMotion ? 0 : context.date.timeIntervalSinceReferenceDate
                for (index, shape) in Self.shapes.enumerated() {
                    let seed = Double(index) + 1
                    // Golden-ratio spread keeps the shapes apart without a random source.
                    let x = (seed * 0.618).truncatingRemainder(dividingBy: 1) * size.width
                    let y = ((seed * 0.37) + time * 0.02 * (1 + seed * 0.1)).truncatingRemainder(dividingBy: 1)
                        * (size.height + 80) - 40
                    let color = skin.enemies[index % skin.enemies.count].opacity(0.22)
                    ctx.fill(PlayfieldArt.path(shape, Position(x: x, y: y), 12 + seed * 0.8), with: .color(color))
                }
            }
        }
        .accessibilityHidden(true)
        .allowsHitTesting(false)
    }
}
