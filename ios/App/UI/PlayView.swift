import AppKitAds
import AppKitShell
import AppKitUI
import SwiftUI

/// Canvas playfield driven by `Arcade` at ~60fps. Touch: hold to play, lift to die.
struct PlayView: View {
    @Environment(AppModel.self) private var model
    @Environment(Monetization.self) private var monetization
    @Environment(Purchases.self) private var purchases
    @Environment(Ads.self) private var ads
    @Environment(\.dismiss) private var dismiss
    @Environment(\.horizontalSizeClass) private var widthClass
    @Environment(\.shellTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @State private var session: PlaySession?

    private var skin: PlayfieldSkin { PlayfieldSkin(model.data.commerce.equipped) }

    var body: some View {
        if let session {
            playContent(session)
        } else {
            skin.ground.ignoresSafeArea()
                .onAppear {
                    session = PlaySession(model: model, monetization: monetization, purchases: purchases, ads: ads)
                    session?.bootstrap()
                }
        }
    }

    private func playContent(_ session: PlaySession) -> some View {
        ZStack {
            skin.ground.ignoresSafeArea()
            field(session)
                .accessibilityIdentifier("play.screen")
                .overlay(alignment: .top) { prompt(session) }
            hud(session)
        }
        // Full-screen field: no bar, no back chevron, no edge swipe out of a run.
        .toolbar(.hidden, for: .navigationBar)
        .navigationBarBackButtonHidden()
        .onDisappear { session.leave(natural: false) }
        // One sheet for continue and game over; Menu pops only after it has gone (see `PlaySession.goToMenu`).
        .sheet(isPresented: sheetShown(session), onDismiss: { sheetGone(session) }, content: { sheet(session) })
        .trackScreen("Play", class: "PlayView")
    }

    /// Sits a margin above the waiting player, in the field's own coordinates, so it clears the player at any size.
    @ViewBuilder
    private func prompt(_ session: PlaySession) -> some View {
        if !session.touching, let state = session.state, !state.isGameOver, !state.hasStarted {
            Text("Hold and drag to play")
                .font(Theme.title)
                .foregroundStyle(Theme.bone)
                .multilineTextAlignment(.center)
                .padding(.horizontal, Space.margin)
                .frame(
                    height: max(0, state.playerPosition.y - evadePlayerRadius() - Space.margin),
                    alignment: .bottom
                )
                .allowsHitTesting(false)
        }
    }

    private func sheet(_ session: PlaySession) -> some View {
        Group {
            switch session.sheet {
            case .continueRun: continueSheet(session)
            case .gameOver, nil: gameOverSheet(session)
            }
        }
        // A regular width centres the sheet at its content's height; a detent would pin a half-empty one to the bottom.
        .presentationDetents(widthClass == .regular ? [.large] : [.medium, .large])
        .presentationSizing(.form.fitted(horizontal: false, vertical: true))
        // A swipe-down left a dead field behind; the sheet's own buttons are the way out (Android: dialogs).
        .interactiveDismissDisabled()
    }

    private func sheetGone(_ session: PlaySession) {
        session.sheetDismissed()
        if session.leavesAfterSheet { dismiss() }
    }

    private func sheetShown(_ session: PlaySession) -> Binding<Bool> {
        Binding(get: { session.sheet != nil }, set: { if !$0 { session.sheet = nil } })
    }

    private func field(_ session: PlaySession) -> some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: session.sheet != nil)) { context in
            Canvas { ctx, _ in
                skin.draw(
                    ctx,
                    state: session.state,
                    trail: session.trail,
                    time: context.date.timeIntervalSinceReferenceDate,
                    still: reduceMotion
                )
            }
            .background(
                GeometryReader { geo in
                    Color.clear.preference(key: PlaySizeKey.self, value: geo.size)
                }
            )
            .onPreferenceChange(PlaySizeKey.self) { session.ensureArcade(size: $0, now: context.date) }
            .onChange(of: context.date) { _, date in session.tick(date) }
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { session.touchMoved(to: $0.location) }
                    .onEnded { _ in session.touchEnded() }
            )
        }
    }

    private func hud(_ session: PlaySession) -> some View {
        GeometryReader { geo in
            HStack {
                Text("\(Int(session.state?.score ?? 0))")
                    .font(Theme.title)
                    .foregroundStyle(Theme.accent)
                    .accessibilityIdentifier("play.score")
                    .allowsHitTesting(false)
                Spacer()
                if session.state?.activeEffects.shieldActive == true {
                    Image(systemName: "shield.fill").foregroundStyle(Theme.accent).allowsHitTesting(false)
                }
                if session.state?.activeEffects.multiplierActive == true {
                    Text("×\(Int(session.state?.activeEffects.multiplierValue ?? 1))")
                        .font(Theme.title)
                        .foregroundStyle(Theme.accent)
                        .allowsHitTesting(false)
                }
                Button {
                    session.leave(natural: false)
                    dismiss()
                } label: {
                    Image(systemName: "xmark")
                        .font(.headline)
                        .foregroundStyle(Theme.bone.opacity(0.8))
                        .frame(width: 44, height: 44)
                        .contentShape(Rectangle())
                }
                .accessibilityLabel("Exit")
                .accessibilityIdentifier("play.exit")
            }
            .padding(Space.item)
            .padding(.leading, geo.windowControls.width)
        }
    }

    private func continueSheet(_ session: PlaySession) -> some View {
        VStack(spacing: Space.item) {
            Text("Continue run").font(Theme.title)
            Text("Watch an ad to continue.")
                .foregroundStyle(theme.inkSecondary)
            Text("\(session.continueSecondsLeft)")
                .font(Theme.hero)
                .foregroundStyle(Theme.accentText)
                .accessibilityIdentifier("play.continueCountdown")
            Button("Watch ad to continue") { Task { await session.watchContinue() } }
                .buttonStyle(.primary)
                .accessibilityIdentifier("play.continue")
            Button("End run") { session.giveUp() }
                .buttonStyle(.secondary)
                .accessibilityIdentifier("play.giveUp")
        }
        .padding(Space.margin)
        .onAppear { session.startContinueCountdown() }
        .onDisappear { session.cancelContinueCountdown() }
    }

    private func gameOverSheet(_ session: PlaySession) -> some View {
        let score = Int(session.state?.score ?? 0)
        let best = max(Int(model.bestScore), score)
        let diamonds = session.diamondsEarned
        return VStack(spacing: Space.item) {
            Text("Game over").font(Theme.title)
            Text("\(score)")
                .font(Theme.hero)
                .foregroundStyle(Theme.accentText)
                .accessibilityIdentifier("play.finalScore")
            Text("Best \(best)")
                .font(Theme.title)
                .foregroundStyle(theme.inkSecondary)
                .accessibilityIdentifier("play.best")
            if diamonds > 0 {
                Text("+\(diamonds) diamonds")
                    .font(Theme.title)
                    .foregroundStyle(Theme.accentText)
                    .accessibilityIdentifier("play.diamondsEarned")
            }
            Button("Retry") { session.retry() }
                .buttonStyle(.primary)
                .accessibilityIdentifier("play.retry")
            HStack(spacing: Space.gutter) {
                ShareLink(item: "I scored \(score) in Evade.") {
                    Text("Share score")
                }
                .buttonStyle(.secondary)
                .accessibilityIdentifier("play.share")
                Button("Menu") { session.goToMenu() }
                    .buttonStyle(.secondary)
                    .accessibilityIdentifier("play.menu")
            }
        }
        .padding(Space.margin)
    }
}

private struct PlaySizeKey: PreferenceKey {
    static let defaultValue: CGSize = .zero
    static func reduce(value: inout CGSize, nextValue: () -> CGSize) { value = nextValue() }
}
