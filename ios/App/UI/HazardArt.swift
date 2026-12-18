import AppKitUI
import SwiftUI

/// One of the game's outlines (`Playfield.properties`) as a SwiftUI shape, so the menus draw the field's own art.
struct HazardShape: Shape {
    let name: String

    func path(in rect: CGRect) -> Path {
        PlayfieldArt.path(name, Position(x: rect.midX, y: rect.midY), min(rect.width, rect.height) / 2)
    }
}

/// The tracked, muted Barlow label over a group of content.
struct GroupLabel: View {
    @Environment(\.shellTheme) private var theme
    private let text: String

    init(_ text: String) {
        self.text = text
    }

    var body: some View {
        Text(text)
            .displayLabel()
            .foregroundStyle(theme.inkSecondary)
            .accessibilityAddTraits(.isHeader)
    }
}

/// Three bars, filled up to `level`: how fast a hazard moves.
struct SpeedMeter: View {
    let level: Int
    var tint: Color = Theme.ink

    var body: some View {
        HStack(spacing: 3) {
            ForEach(1 ... 3, id: \.self) { bar in
                Rectangle()
                    .fill(bar <= level ? tint : tint.opacity(0.18))
                    .frame(width: 16, height: 6)
            }
        }
        .accessibilityHidden(true)
    }
}

/// The diamond currency mark, drawn with the field's diamond outline.
struct DiamondMark: View {
    var size: CGFloat = 16

    var body: some View {
        HazardShape(name: "diamond")
            .fill(Theme.accent)
            .frame(width: size, height: size)
            .accessibilityHidden(true)
    }
}

/// A still slice of the field drawn with a loadout: its ground, the player with trail and glow, and the enemy
/// palette when `showsEnemies`. The shop's loadout strip and every shop tile use it.
struct LoadoutPreview: View {
    let selection: EquippedCosmetics
    var showsEnemies = true
    var playerRadius: CGFloat = 18

    private static let enemyShapes = ["hexagon", "diamond", "triangle", "star"]
    private static let enemySpots: [CGPoint] = [
        .init(x: 0.12, y: 0.3),
        .init(x: 0.86, y: 0.24),
        .init(x: 0.72, y: 0.74),
        .init(x: 0.2, y: 0.76)
    ]

    var body: some View {
        let skin = PlayfieldSkin(selection)
        Canvas { ctx, size in
            ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(skin.ground))
            if showsEnemies {
                let radius = min(size.width, size.height) * 0.1
                for (index, shape) in Self.enemyShapes.enumerated() {
                    let spot = Self.enemySpots[index]
                    let center = Position(x: spot.x * size.width, y: spot.y * size.height)
                    ctx.fill(PlayfieldArt.path(shape, center, radius), with: .color(skin.enemies[index % skin.enemies.count]))
                }
            }
            let center = Position(x: size.width / 2 + playerRadius, y: size.height / 2)
            let trail = (0 ..< 8).map { Position(x: center.x - Double(8 - $0) * playerRadius * 0.55, y: center.y) }
            skin.drawTrail(ctx, trail: trail, radius: playerRadius)
            if let glow = skin.glow(0.3) {
                var aura = ctx
                aura.addFilter(.blur(radius: playerRadius * 0.4))
                aura.fill(PlayfieldArt.path(selection.playerShape, center, playerRadius * 1.45), with: .color(glow))
            }
            ctx.fill(PlayfieldArt.path(selection.playerShape, center, playerRadius), with: .color(skin.player))
        }
        .accessibilityHidden(true)
    }
}

/// The one banner (DESIGN.md "Art"): a still slice of the field, content width, 5:2, square corners.
struct FieldBanner: View {
    let selection: EquippedCosmetics

    var body: some View {
        LoadoutPreview(selection: selection)
            .aspectRatio(Art.banner, contentMode: .fit)
            .frame(maxWidth: .infinity)
    }
}

/// A hazard crossing its rect from one side to the opposite one, as in a run. `from` and `to` are unit points on
/// the edges (0 or 1 on one axis); a shape starts and ends just outside the rect, so it pops in from that side.
struct HazardCrossing {
    let shape: String
    /// Crossings per second.
    let speed: Double
    let phase: Double
    let from: CGPoint
    let to: CGPoint

    func center(at time: Double, in size: CGSize, radius: Double) -> Position {
        let progress = (time * speed + phase).truncatingRemainder(dividingBy: 1)
        let unitX = from.x + (to.x - from.x) * progress
        let unitY = from.y + (to.y - from.y) * progress
        // 0 and 1 land one radius past the edge.
        return Position(x: unitX * (size.width + 2 * radius) - radius, y: unitY * (size.height + 2 * radius) - radius)
    }

    /// The game's speed classes (How to play): circles and hexagons slow, squares and diamonds fast, triangles and
    /// stars fastest, as multiples of the slow speed.
    private static let shapes: [(name: String, pace: Double)] = [
        ("hexagon", 1), ("diamond", 1.6), ("triangle", 2.4), ("star", 2.4), ("square", 1.6), ("circle", 1)
    ]

    /// `count` crossings from every side in turn, lanes spread by the golden ratio, no random source. `speed` is
    /// the slow class's crossings per second.
    static func field(_ count: Int, speed: Double) -> [HazardCrossing] {
        (0 ..< count).map { index in
            let lane = (Double(index + 1) * 0.618).truncatingRemainder(dividingBy: 1)
            let exit = (lane + 0.35).truncatingRemainder(dividingBy: 1)
            let edges: (CGPoint, CGPoint) = switch index % 4 {
            case 0: (CGPoint(x: 0, y: lane), CGPoint(x: 1, y: exit))
            case 1: (CGPoint(x: lane, y: 0), CGPoint(x: exit, y: 1))
            case 2: (CGPoint(x: 1, y: lane), CGPoint(x: 0, y: exit))
            default: (CGPoint(x: lane, y: 1), CGPoint(x: exit, y: 0))
            }
            let shape = shapes[index % shapes.count]
            return HazardCrossing(shape: shape.name, speed: speed * shape.pace, phase: lane, from: edges.0, to: edges.1)
        }
    }
}

/// Hazards crossing the rect from every side in the equipped enemy colours: the main menu's backdrop and the
/// onboarding dodge step. Still under Reduce Motion.
struct HazardField: View {
    let crossings: [HazardCrossing]
    var radius: Double = 20
    var opacity: Double = 1
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// The menu stays in the navigation stack under a run: its 60 fps backdrop stops while covered.
    @State private var onScreen = false

    var body: some View {
        let enemies = PlayfieldSkin(model.data.commerce.equipped).enemies
        TimelineView(.animation(paused: reduceMotion || !onScreen)) { context in
            Canvas { ctx, size in
                let time = reduceMotion ? 0 : context.date.timeIntervalSinceReferenceDate
                for (index, crossing) in crossings.enumerated() {
                    let center = crossing.center(at: time, in: size, radius: radius)
                    let color = enemies[index % enemies.count].opacity(opacity)
                    ctx.fill(PlayfieldArt.path(crossing.shape, center, radius), with: .color(color))
                }
            }
        }
        .clipped()
        .accessibilityHidden(true)
        .allowsHitTesting(false)
        .onAppear { onScreen = true }
        .onDisappear { onScreen = false }
    }
}

/// The one yellow action on a screen: Play, Next, Retry, Watch ad.
struct PrimaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Theme.title)
            .foregroundStyle(Theme.onAccent)
            .frame(maxWidth: .infinity, minHeight: 72)
            .background(Theme.accent.opacity(configuration.isPressed ? 0.8 : 1))
    }
}

extension ButtonStyle where Self == PrimaryButtonStyle {
    static var primary: PrimaryButtonStyle { PrimaryButtonStyle() }
}

/// Every other action: a square ink outline with the display label. Leaderboard, Share score, Menu, End run.
struct SecondaryButtonStyle: ButtonStyle {
    @Environment(\.shellTheme) private var theme

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .displayLabel()
            .foregroundStyle(theme.ink)
            .frame(maxWidth: .infinity, minHeight: 52)
            .contentShape(Rectangle())
            .overlay { Rectangle().strokeBorder(theme.ink, lineWidth: 2) }
            .opacity(configuration.isPressed ? 0.6 : 1)
    }
}

extension ButtonStyle where Self == SecondaryButtonStyle {
    static var secondary: SecondaryButtonStyle { SecondaryButtonStyle() }
}
