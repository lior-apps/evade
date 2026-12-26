import AppKitUI
import SwiftUI

/// Hazard-field menu (DESIGN.md): drifting hazards, the headline wordmark upper left, then a full-width stack at the
/// bottom: primary Play, and Shop, High scores, How to play and Settings as full-width secondary buttons under it.
/// A wide window keeps the same parts around a live field: over the buttons, or beside them in landscape.
struct MainMenuView: View {
    private static let backdrop = HazardCrossing.field(15, speed: 0.04)
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        GeometryReader { geo in
            switch ScreenLayout(geo.size, typeSize) {
            case .column:
                // Landscape phones and large type: the column scrolls instead of clipping the stack.
                ViewThatFits(in: .vertical) {
                    column
                    ScrollView { column }
                }
                .padding(.top, geo.windowControls.height)
                .frame(maxWidth: .infinity)
                .background {
                    HazardField(crossings: Self.backdrop, radius: 16, opacity: 0.22).ignoresSafeArea()
                }
            case .stacked:
                WidePage(height: geo.size.height) {
                    VStack(spacing: Space.item) {
                        header.padding(.top, geo.windowControls.height)
                        FieldStage(selection: model.data.commerce.equipped)
                        play
                        HStack(spacing: Space.small) { links }
                    }
                }
            case .side:
                WidePage(height: geo.size.height) {
                    HStack(spacing: Space.wide) {
                        FieldStage(selection: model.data.commerce.equipped)
                        VStack(spacing: Space.section) {
                            header
                            VStack(spacing: Space.small) {
                                play
                                links
                            }
                        }
                        .frame(width: Space.aside)
                    }
                }
            }
        }
        .background(theme.background.ignoresSafeArea())
        .toolbar(.hidden, for: .navigationBar)
        .trackScreen("MainMenu", class: "MainMenuView")
    }

    private var column: some View {
        VStack(alignment: .leading, spacing: 0) {
            header
            Spacer(minLength: Space.section)
            VStack(spacing: Space.small) {
                play
                links
            }
        }
        .frame(maxWidth: Space.content, alignment: .leading)
        .padding(.horizontal, Space.margin)
        .padding(.vertical, Space.item)
        .frame(maxWidth: .infinity)
    }

    private var header: some View {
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
        }
    }

    private var play: some View {
        NavigationLink {
            PlayView()
        } label: {
            Text("Play")
        }
        .buttonStyle(.primary)
        .accessibilityIdentifier("menu.play")
    }

    @ViewBuilder
    private var links: some View {
        link("Shop", id: "menu.shop") { ShopView() }
        link("High scores", id: "menu.scores") { HighScoresView() }
        link("How to play", id: "menu.instructions") { InstructionsView() }
        link("Settings", id: "menu.settings") { SettingsView() }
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
