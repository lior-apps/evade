import AppKitUI
import SwiftUI

/// First-run onboarding (DESIGN.md "Onboarding"): four full-screen steps, each a small live field drawn with the
/// equipped skin. The kit's `Tutorial` keeps seen/replay and the test ids; Play on the last step starts a run.
struct OnboardingView: View {
    @Environment(AppModel.self) private var model
    @Environment(Tutorial.self) private var tutorial
    @Environment(\.shellTheme) private var theme
    @State private var step = 0

    private let steps = OnboardingStep.allCases
    private var isLast: Bool { step == steps.count - 1 }

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 6) {
                ForEach(steps.indices, id: \.self) { index in
                    Button {
                        withAnimation(.snappy) { step = index }
                    } label: {
                        Rectangle()
                            .fill(index <= step ? Theme.accent : theme.ink.opacity(0.15))
                            .frame(height: 4)
                            .frame(maxWidth: .infinity, minHeight: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Step \(index + 1) of \(steps.count)")
                }
                Button("Skip") { tutorial.isPresented = false }
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(theme.inkSecondary)
                    .frame(minWidth: 44, minHeight: 44)
                    .padding(.leading, 6)
                    .opacity(isLast ? 0 : 1)
                    .disabled(isLast)
                    .testId(ShellID.tutorialSkip)
            }
            .padding(.horizontal, 24)

            TabView(selection: $step) {
                ForEach(steps.indices, id: \.self) { index in
                    OnboardingPage(step: steps[index], number: index + 1).tag(index)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))

            Button(isLast ? "Play" : "Next", action: advance)
                .buttonStyle(.primary)
                .padding(.horizontal, 24)
                .padding(.bottom, 8)
                .testId(ShellID.tutorialNext)
        }
        .background(theme.background.ignoresSafeArea())
        .trackScreen("Onboarding", class: "OnboardingView")
    }

    private func advance() {
        guard isLast else {
            withAnimation(.snappy) { step += 1 }
            return
        }
        tutorial.isPresented = false
        model.destination = .play
    }
}

enum OnboardingStep: CaseIterable {
    case move, dodge, pickups, diamonds
}

private struct OnboardingPage: View {
    let step: OnboardingStep
    let number: Int
    @Environment(\.shellTheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            OnboardingStage(step: step)
                .frame(maxWidth: .infinity, minHeight: 200, maxHeight: 380)
                .clipped()
            // One Text per line: SwiftUI has no negative leading, and the display lines sit tight (DESIGN.md).
            VStack(alignment: .leading, spacing: -6) {
                ForEach(Array(headline.enumerated()), id: \.offset) { _, line in
                    Text(line.text).foregroundStyle(line.color ?? theme.ink)
                }
            }
            .font(theme.display(.largeTitle, size: 60))
            .textCase(.uppercase)
            .padding(.top, 28)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(.isHeader)
            .testId(ShellID.tutorialStep(number))
            Text(detail)
                .font(.body)
                .foregroundStyle(theme.inkSecondary)
                .padding(.top, 10)
            Spacer(minLength: 16)
        }
        .padding(.horizontal, 24)
        .padding(.top, 16)
    }

    private var headline: [(text: String, color: Color?)] {
        switch step {
        case .move: [("Hold", nil), ("& drag", nil)]
        case .dodge: [("Dodge", nil), ("the shapes", nil)]
        case .pickups: [("Green helps.", nil), ("Red hurts.", Theme.danger)]
        case .diamonds: [("Score buys", nil), ("style", Theme.accent)]
        }
    }

    private var detail: String {
        switch step {
        case .move: "Lift your finger and the run ends."
        case .dodge: "Shapes come from every side. Triangles and stars are fastest."
        case .pickups: "Green octagons give points, a shield or 3× score."
        case .diamonds: "Every 100 points earns a diamond for the shop."
        }
    }
}

/// The live field above each step, drawn with the equipped skin. Still under Reduce Motion.
private struct OnboardingStage: View {
    let step: OnboardingStep
    @Environment(\.shellTheme) private var theme
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let skin = PlayfieldSkin(model.data.commerce.equipped)
        ZStack {
            skin.ground
            if step == .dodge {
                dodge(skin)
            } else {
                TimelineView(.animation(paused: reduceMotion)) { context in
                    let time = reduceMotion ? 0 : context.date.timeIntervalSinceReferenceDate
                    switch step {
                    case .move: Canvas { ctx, size in Self.drawMove(ctx, size, skin, time) }
                    case .pickups: pickups(time)
                    default: diamonds(skin)
                    }
                }
            }
        }
        .accessibilityHidden(true)
    }

    private static func drawMove(_ ctx: GraphicsContext, _ size: CGSize, _ skin: PlayfieldSkin, _ time: Double) {
        var track = Path()
        track.move(to: CGPoint(x: size.width * 0.14, y: size.height / 2))
        track.addLine(to: CGPoint(x: size.width * 0.86, y: size.height / 2))
        ctx.stroke(track, with: .color(Theme.bone.opacity(0.18)), style: StrokeStyle(lineWidth: 2, dash: [6, 6]))
        let center = Position(x: size.width / 2 + sin(time * 2.2) * size.width * 0.28, y: size.height / 2)
        let finger = PlayfieldArt.path("circle", center, 34)
        ctx.fill(finger, with: .color(Theme.bone.opacity(0.12)))
        ctx.stroke(finger, with: .color(Theme.bone.opacity(0.55)), lineWidth: 2)
        ctx.fill(PlayfieldArt.path(skin.selection.playerShape, center, 18), with: .color(skin.player))
    }

    private static let crossings = HazardCrossing.field(5, speed: 0.18)

    private func dodge(_ skin: PlayfieldSkin) -> some View {
        VStack(spacing: 0) {
            HazardField(crossings: Self.crossings)
                .overlay {
                    HazardShape(name: skin.selection.playerShape).fill(skin.player).frame(width: 30, height: 30)
                }
            HStack {
                ForEach(Array(["Slow", "Fast", "Fastest"].enumerated()), id: \.offset) { index, label in
                    HStack(spacing: 8) {
                        Text(label.uppercased()).font(theme.display(.body, size: 16)).tracking(1)
                        SpeedMeter(level: index + 1, tint: Theme.bone)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .foregroundStyle(Theme.bone)
            .frame(height: 44)
            .background(.black.opacity(0.3))
        }
    }

    private func pickups(_ time: Double) -> some View {
        let pulse = 1 + 0.08 * sin(time * 3.5)
        return HStack(spacing: 0) {
            pickup("octagon", PlayfieldArt.palette("booster")[0], symbol: "plus", lines: ["+10 points", "Shield", "3× score"], scale: pulse)
            Rectangle().fill(Theme.bone.opacity(0.1)).frame(width: 1)
            pickup(
                "octagon",
                PlayfieldArt.palette("debuff")[0],
                symbol: "arrow.up.left.and.arrow.down.right",
                lines: ["Bigger hitbox", "For 3 seconds"],
                scale: 2 - pulse
            )
        }
    }

    private func pickup(_ shape: String, _ color: Color, symbol: String, lines: [String], scale: Double) -> some View {
        VStack(spacing: 16) {
            HazardShape(name: shape)
                .fill(color)
                .overlay { Image(systemName: symbol).font(.system(size: 30, weight: .heavy)).foregroundStyle(.black) }
                .frame(width: 96, height: 96)
                .scaleEffect(scale)
            VStack(spacing: 4) {
                ForEach(lines, id: \.self) { Text($0.uppercased()) }
            }
            .font(theme.display(.body, size: 18))
            .tracking(0.8)
            .foregroundStyle(color)
        }
        .frame(maxWidth: .infinity)
    }

    private func diamonds(_ skin: PlayfieldSkin) -> some View {
        VStack(spacing: 6) {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text("100").font(theme.display(.body, size: 104))
                Text("PTS").font(theme.display(.body, size: 22)).opacity(0.7)
            }
            .foregroundStyle(Theme.bone)
            Image(systemName: "arrow.down").font(.title2.weight(.bold)).foregroundStyle(Theme.bone.opacity(0.7))
            HStack(spacing: 14) {
                DiamondMark(size: 52)
                Text("1").font(theme.display(.body, size: 92)).foregroundStyle(Theme.accent)
            }
            HStack(spacing: 10) {
                ForEach(["cyan", "pink", "orange", "purple", "ice"], id: \.self) { id in
                    Circle().fill(PlayfieldArt.palette("player." + id)[0]).frame(width: 22, height: 22)
                }
            }
            .padding(.top, 18)
        }
        .minimumScaleFactor(0.6)
    }
}
