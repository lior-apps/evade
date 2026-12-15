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

    var body: some View {
        if let session {
            playContent(session)
        } else {
            theme.background.ignoresSafeArea()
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
            theme.background.ignoresSafeArea()
            field(session)
            hud(session)
            if !session.touching, session.state?.isGameOver != true, session.state?.hasStarted != true {
                Text("Touch to start")
                    .font(theme.display(.title2, size: 22))
                    .foregroundStyle(theme.ink)
                    .allowsHitTesting(false)
            }
        }
        .accessibilityIdentifier("play.screen")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button("Exit") {
                    session.leave(natural: false)
                    dismiss()
                }
                .accessibilityIdentifier("play.exit")
            }
        }
        .onDisappear { session.leave(natural: false) }
        .sheet(isPresented: $session.showContinue) { continueSheet(session) }
        .sheet(isPresented: $session.showGameOver) { gameOverSheet(session) }
        .trackScreen("Play", class: "PlayView")
    }

    private func field(_ session: PlaySession) -> some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: session.showContinue || session.showGameOver)) { context in
            Canvas { ctx, _ in
                PlayfieldRenderer.draw(ctx: ctx, state: session.state)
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
                Spacer()
                if session.state?.activeEffects.shieldActive == true {
                    Image(systemName: "shield.fill").foregroundStyle(Theme.accent)
                }
                if session.state?.activeEffects.multiplierActive == true {
                    Text("×\(Int(session.state?.activeEffects.multiplierValue ?? 1))")
                        .font(.headline)
                        .foregroundStyle(Theme.accent)
                }
            }
            .padding()
            Spacer()
        }
        .allowsHitTesting(false)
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

enum PlayfieldRenderer {
    static func draw(ctx: GraphicsContext, state: GameState?) {
        guard let state else { return }
        let playerR = evadePlayerRadius() * (state.activeEffects.enlargeActive ? state.activeEffects.enlargeScale : 1)
        let enemyR = evadeEnemyRadius()
        for enemy in state.enemies {
            let rect = CGRect(
                x: enemy.position.x - enemyR,
                y: enemy.position.y - enemyR,
                width: enemyR * 2,
                height: enemyR * 2
            )
            ctx.fill(Path(ellipseIn: rect), with: .color(color(enemy.colorVariant)))
        }
        for booster in state.boosters {
            let rect = CGRect(x: booster.position.x - 18, y: booster.position.y - 18, width: 36, height: 36)
            ctx.fill(Path(ellipseIn: rect), with: .color(Theme.accent.opacity(0.85)))
        }
        for debuff in state.debuffs {
            let rect = CGRect(x: debuff.position.x - 18, y: debuff.position.y - 18, width: 36, height: 36)
            ctx.fill(Path(ellipseIn: rect), with: .color(Theme.danger.opacity(0.85)))
        }
        let player = CGRect(
            x: state.playerPosition.x - playerR,
            y: state.playerPosition.y - playerR,
            width: playerR * 2,
            height: playerR * 2
        )
        ctx.fill(Path(ellipseIn: player), with: .color(Color(uiColor: UIColor(hex: 0x3DDC97))))
        if state.activeEffects.shieldActive {
            ctx.stroke(Path(ellipseIn: player.insetBy(dx: -6, dy: -6)), with: .color(Theme.accent), lineWidth: 3)
        }
    }

    private static func color(_ variant: UInt8) -> Color {
        let hex: UInt32 = switch variant % 4 {
        case 0: 0xFF5A5F
        case 1: 0xFF8A5B
        case 2: 0xC77DFF
        default: 0x4CC9F0
        }
        return Color(uiColor: UIColor(hex: hex))
    }
}

private struct PlaySizeKey: PreferenceKey {
    static let defaultValue: CGSize = .zero
    static func reduce(value: inout CGSize, nextValue: () -> CGSize) { value = nextValue() }
}
