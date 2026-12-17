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
    @Environment(\.shellTheme) private var theme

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

    @ViewBuilder
    private func playContent(_ session: PlaySession) -> some View {
        @Bindable var session = session
        ZStack {
            skin.ground.ignoresSafeArea()
            field(session)
                .accessibilityIdentifier("play.screen")
            hud(session)
            if !session.touching, session.state?.isGameOver != true, session.state?.hasStarted != true {
                Text("Hold and drag to play")
                    .font(theme.display(.title2, size: 22))
                    .foregroundStyle(.white)
                    .allowsHitTesting(false)
            }
        }
        // Full-screen field: no bar, no back chevron, no edge swipe out of a run.
        .toolbar(.hidden, for: .navigationBar)
        .navigationBarBackButtonHidden()
        .onDisappear { session.leave(natural: false) }
        .sheet(isPresented: $session.showContinue) { continueSheet(session) }
        .sheet(isPresented: $session.showGameOver) { gameOverSheet(session) }
        .trackScreen("Play", class: "PlayView")
    }

    private func field(_ session: PlaySession) -> some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: session.showContinue || session.showGameOver)) { context in
            Canvas { ctx, _ in
                skin.draw(ctx, state: session.state, trail: session.trail, time: context.date.timeIntervalSinceReferenceDate)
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
        VStack {
            HStack {
                Text("\(Int(session.state?.score ?? 0))")
                    .font(theme.display(.title, size: 32))
                    .foregroundStyle(Theme.accent)
                    .accessibilityIdentifier("play.score")
                    .allowsHitTesting(false)
                Spacer()
                if session.state?.activeEffects.shieldActive == true {
                    Image(systemName: "shield.fill").foregroundStyle(Theme.accent).allowsHitTesting(false)
                }
                if session.state?.activeEffects.multiplierActive == true {
                    Text("×\(Int(session.state?.activeEffects.multiplierValue ?? 1))")
                        .font(.headline)
                        .foregroundStyle(Theme.accent)
                        .allowsHitTesting(false)
                }
                Button {
                    session.leave(natural: false)
                    dismiss()
                } label: {
                    Image(systemName: "xmark")
                        .font(.headline)
                        .foregroundStyle(.white.opacity(0.8))
                        .frame(width: 44, height: 44)
                        .contentShape(Rectangle())
                }
                .accessibilityLabel("Exit")
                .accessibilityIdentifier("play.exit")
            }
            .padding()
            Spacer()
        }
    }

    private func continueSheet(_ session: PlaySession) -> some View {
        VStack(spacing: 20) {
            Text("Continue run").font(theme.display(.title, size: 28))
            Text("Watch an ad to continue.")
                .foregroundStyle(theme.inkSecondary)
            Text("\(session.continueSecondsLeft)")
                .font(theme.display(.largeTitle, size: 48))
                .foregroundStyle(Theme.accent)
                .accessibilityIdentifier("play.continueCountdown")
            Button("Watch ad to continue") { Task { await session.watchContinue() } }
                .buttonStyle(.borderedProminent)
                .tint(Theme.accent)
                .foregroundStyle(Theme.onAccent)
                .accessibilityIdentifier("play.continue")
            Button("End run") { session.giveUp() }
                .accessibilityIdentifier("play.giveUp")
        }
        .padding(32)
        .presentationDetents([.medium])
        .onAppear { session.startContinueCountdown() }
        .onDisappear { session.cancelContinueCountdown() }
    }

    private func gameOverSheet(_ session: PlaySession) -> some View {
        let score = Int(session.state?.score ?? 0)
        let best = max(Int(model.bestScore), score)
        let diamonds = session.diamondsEarned
        return VStack(spacing: 16) {
            Text("Game over").font(theme.display(.title, size: 28))
            Text("\(score)")
                .font(theme.display(.largeTitle, size: 64))
                .foregroundStyle(Theme.accent)
                .accessibilityIdentifier("play.finalScore")
            Text("Best \(best)")
                .font(.headline)
                .foregroundStyle(theme.inkSecondary)
                .accessibilityIdentifier("play.best")
            if diamonds > 0 {
                Text("+\(diamonds) diamonds")
                    .font(.headline)
                    .foregroundStyle(Theme.accent)
                    .accessibilityIdentifier("play.diamondsEarned")
            }
            ShareLink(item: "I scored \(score) in Evade.") {
                Text("Share score")
            }
            .accessibilityIdentifier("play.share")
            Button("Retry") { session.retry() }
                .buttonStyle(.borderedProminent)
                .tint(Theme.accent)
                .foregroundStyle(Theme.onAccent)
                .accessibilityIdentifier("play.retry")
            Button("Menu") {
                session.leave(natural: false)
                dismiss()
            }
            .accessibilityIdentifier("play.menu")
        }
        .padding(32)
        .presentationDetents([.medium])
    }
}

private struct PlaySizeKey: PreferenceKey {
    static let defaultValue: CGSize = .zero
    static func reduce(value: inout CGSize, nextValue: () -> CGSize) { value = nextValue() }
}
