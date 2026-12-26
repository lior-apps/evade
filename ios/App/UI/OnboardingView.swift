import AppKitUI
import SwiftUI

/// First-run onboarding (DESIGN.md "Onboarding"): four full-screen steps, each a small live field drawn with the
/// equipped skin. The kit's `Tutorial` keeps seen/replay and the test ids; Play on the last step starts a run.
struct OnboardingView: View {
    @Environment(AppModel.self) private var model
    @Environment(Tutorial.self) private var tutorial
    @Environment(\.shellTheme) private var theme
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var step = 0

    private let steps = OnboardingStep.allCases
    private var isLast: Bool { step == steps.count - 1 }

    var body: some View {
        GeometryReader { geo in
            content(ScreenLayout(geo.size, typeSize)).padding(.top, geo.windowControls.height)
        }
        .background(theme.background.ignoresSafeArea())
        .trackScreen("Onboarding", class: "OnboardingView")
    }

    private func content(_ layout: ScreenLayout) -> some View {
        VStack(spacing: 0) {
            HStack(spacing: Space.gutter) {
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
                    .font(Theme.link)
                    .foregroundStyle(theme.inkSecondary)
                    .frame(minWidth: 44, minHeight: 44)
                    .padding(.leading, Space.gutter)
                    .opacity(isLast ? 0 : 1)
                    .disabled(isLast)
                    .testId(ShellID.tutorialSkip)
            }
            .onboardingColumn(layout)

            TabView(selection: $step) {
                ForEach(steps.indices, id: \.self) { index in
                    OnboardingPage(step: steps[index], number: index + 1, layout: layout) {
                        // A wide lesson is one group with its action. Neighbour pages stay loaded: hide theirs.
                        next.accessibilityHidden(index != step)
                    }
                    .tag(index)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))

            if layout == .column {
                next
                    .onboardingColumn(layout)
                    .padding(.bottom, Space.small)
            }
        }
    }

    private var next: some View {
        Button(isLast ? "Play" : "Next", action: advance)
            .buttonStyle(.primary)
            .testId(ShellID.tutorialNext)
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

private extension View {
    @ViewBuilder
    func onboardingColumn(_ layout: ScreenLayout) -> some View {
        if layout == .column { screenColumn() } else { padding(.horizontal, Space.wide) }
    }
}

private struct OnboardingPage<Action: View>: View {
    let step: OnboardingStep
    let number: Int
    let layout: ScreenLayout
    @ViewBuilder let action: Action
    @Environment(\.shellTheme) private var theme

    var body: some View {
        Group {
            switch layout {
            case .column:
                VStack(alignment: .leading, spacing: 0) {
                    OnboardingStage(step: step)
                        .aspectRatio(Art.stage, contentMode: .fit)
                        .frame(maxWidth: .infinity)
                        .clipped()
                    words.padding(.top, Space.section)
                    Spacer(minLength: Space.item)
                }
            case .stacked:
                VStack(alignment: .leading, spacing: Space.section) {
                    OnboardingStage(step: step).aspectRatio(Art.wideStage, contentMode: .fit).clipped()
                    words
                    action
                }
                .frame(maxHeight: .infinity)
                .padding(.bottom, Space.section)
            case .side:
                HStack(spacing: Space.wide) {
                    OnboardingStage(step: step).clipped()
                    VStack(alignment: .leading, spacing: Space.section) {
                        words
                        action
                    }
                    .frame(width: Space.aside)
                }
                .padding(.bottom, Space.item)
            }
        }
        .padding(.top, layout == .column ? Space.item : Space.small)
        .onboardingColumn(layout)
    }

    private var words: some View {
        VStack(alignment: .leading, spacing: 0) {
            // One Text per line: SwiftUI has no negative leading, and the display lines sit tight (DESIGN.md).
            VStack(alignment: .leading, spacing: -6) {
                ForEach(Array(headline.enumerated()), id: \.offset) { _, line in
                    Text(line.text).foregroundStyle(line.color ?? theme.ink)
                }
            }
            .font(Theme.headline)
            .textCase(.uppercase)
            .fixedSize(horizontal: false, vertical: true)
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(.isHeader)
            .testId(ShellID.tutorialStep(number))
            Text(detail)
                .font(.body)
                .foregroundStyle(theme.inkSecondary)
                .padding(.top, Space.small)
        }
    }

    private var headline: [(text: String, color: Color?)] {
        switch step {
        case .move: [("Hold", nil), ("& drag", nil)]
        case .dodge: [("Dodge", nil), ("the shapes", nil)]
        case .pickups: [("Green helps.", nil), ("Red hurts.", Theme.danger)]
        case .diamonds: [("Score buys", nil), ("style", Theme.accentText)]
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

/// The live field of each step, drawn with the equipped skin. Still under Reduce Motion.
struct OnboardingStage: View {
    let step: OnboardingStep
    @Environment(\.shellTheme) private var theme
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @ScaledMetric(relativeTo: .title) private var symbolSize = 28.0
    @ScaledMetric(relativeTo: .title2) private var arrowSize = 22.0

    var body: some View {
        let skin = PlayfieldSkin(model.data.commerce.equipped)
        GeometryReader { geo in
            let scale = Self.scale(geo.size)
            ZStack {
                skin.ground
                if step == .dodge {
                    dodge(skin, geo.size, scale)
                } else {
                    TimelineView(.animation(paused: reduceMotion)) { context in
                        let time = reduceMotion ? 0 : context.date.timeIntervalSinceReferenceDate
                        switch step {
                        case .move: Canvas { ctx, size in Self.drawMove(ctx, size, skin, time, scale) }
                        case .pickups: pickups(time, scale)
                        default: diamonds(skin, scale)
                        }
                    }
                }
            }
        }
        .accessibilityHidden(true)
    }

    /// The art is drawn for a phone's 392 x 294 stage and keeps its share of a larger one, up to double.
    private static func scale(_ size: CGSize) -> Double {
        min(max(min(size.width / 392, size.height / 294), 1), 2)
    }

    private static func label(_ scale: Double) -> Font {
        .custom(Theme.displayFace, size: 17 * scale, relativeTo: .headline)
    }

    private static func drawMove(
        _ ctx: GraphicsContext,
        _ size: CGSize,
        _ skin: PlayfieldSkin,
        _ time: Double,
        _ scale: Double
    ) {
        var track = Path()
        track.move(to: CGPoint(x: size.width * 0.14, y: size.height / 2))
        track.addLine(to: CGPoint(x: size.width * 0.86, y: size.height / 2))
        ctx.stroke(track, with: .color(Theme.bone.opacity(0.18)), style: StrokeStyle(lineWidth: 2, dash: [6, 6]))
        let center = Position(x: size.width / 2 + sin(time * 2.2) * size.width * 0.28, y: size.height / 2)
        let finger = PlayfieldArt.path("circle", center, 34 * scale)
        ctx.fill(finger, with: .color(Theme.bone.opacity(0.12)))
        ctx.stroke(finger, with: .color(Theme.bone.opacity(0.55)), lineWidth: 2)
        ctx.fill(PlayfieldArt.path(skin.selection.playerShape, center, 18 * scale), with: .color(skin.player))
    }

    private func dodge(_ skin: PlayfieldSkin, _ size: CGSize, _ scale: Double) -> some View {
        let count = max(Int(size.width * size.height / (23000 * scale * scale)), 5)
        let field = CGSize(width: size.width, height: size.height - 44)
        return VStack(spacing: 0) {
            HazardField(crossings: HazardCrossing.field(count, speed: 0.18, around: field, gap: 40 * scale), radius: 20 * scale)
                .overlay {
                    HazardShape(name: skin.selection.playerShape).fill(skin.player).frame(width: 30 * scale, height: 30 * scale)
                }
            HStack(spacing: 0) {
                Spacer(minLength: 0)
                ForEach(Array(["Slow", "Fast", "Fastest"].enumerated()), id: \.offset) { index, label in
                    HStack(spacing: Space.small) {
                        Text(label).displayLabel()
                        SpeedMeter(level: index + 1, tint: Theme.bone)
                    }
                    Spacer(minLength: 0)
                }
            }
            .foregroundStyle(Theme.bone)
            .frame(height: 44)
            .background(.black.opacity(0.3))
        }
    }

    private func pickups(_ time: Double, _ scale: Double) -> some View {
        let pulse = 1 + 0.08 * sin(time * 3.5)
        return HStack(spacing: 0) {
            pickup("octagon", PlayfieldArt.palette("booster")[0], symbol: "plus", lines: ["+10 points", "Shield", "3× score"], pulse, scale)
            Rectangle().fill(Theme.bone.opacity(0.1)).frame(width: 1)
            pickup(
                "octagon",
                PlayfieldArt.palette("debuff")[0],
                symbol: "arrow.up.left.and.arrow.down.right",
                lines: ["Bigger hitbox", "For 3 seconds"],
                2 - pulse,
                scale
            )
        }
    }

    private func pickup(_ shape: String, _ color: Color, symbol: String, lines: [String], _ pulse: Double, _ scale: Double) -> some View {
        VStack(spacing: Space.item * scale) {
            HazardShape(name: shape)
                .fill(color)
                .overlay { Image(systemName: symbol).font(.system(size: symbolSize * scale, weight: .heavy)).foregroundStyle(.black) }
                .frame(width: 96 * scale, height: 96 * scale)
                .scaleEffect(pulse)
            VStack(spacing: Space.tight) {
                ForEach(lines, id: \.self) { Text($0) }
            }
            .font(Self.label(scale)).tracking(Theme.labelTracking).textCase(.uppercase)
            .foregroundStyle(color)
        }
        .frame(maxWidth: .infinity)
    }

    private func diamonds(_ skin: PlayfieldSkin, _ scale: Double) -> some View {
        let number = Font.custom(Theme.displayFace, size: 60 * scale, relativeTo: .largeTitle)
        return VStack(spacing: Space.gutter * scale) {
            HStack(alignment: .firstTextBaseline, spacing: Space.small) {
                Text("100").font(number)
                Text("Pts").font(Self.label(scale)).tracking(Theme.labelTracking).textCase(.uppercase).opacity(0.7)
            }
            .foregroundStyle(Theme.bone)
            Image(systemName: "arrow.down").font(.system(size: arrowSize * scale, weight: .bold)).foregroundStyle(Theme.bone.opacity(0.7))
            HStack(spacing: Space.item) {
                DiamondMark(size: 40 * scale)
                Text("1").font(number).foregroundStyle(Theme.accent)
            }
            HStack(spacing: Space.small) {
                ForEach(["cyan", "pink", "orange", "purple", "ice"], id: \.self) { id in
                    Circle().fill(PlayfieldArt.palette("player." + id)[0]).frame(width: 22 * scale, height: 22 * scale)
                }
            }
            .padding(.top, Space.item)
        }
        .minimumScaleFactor(0.6)
    }
}
