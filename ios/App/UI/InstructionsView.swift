import AppKitUI
import SwiftUI

/// How to play as a field guide: the game's own shapes carry it, words are cut to labels.
struct InstructionsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme
    @Environment(\.dynamicTypeSize) private var typeSize
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// One height for the words under every card, so the two columns line up: three hazard rows and their gaps.
    @ScaledMetric(relativeTo: .headline) private var cardContent: CGFloat = 156

    private static let speeds: [(label: String, shapes: [String])] = [
        ("Slow", ["circle", "hexagon"]),
        ("Fast", ["square", "diamond"]),
        ("Fastest", ["triangle", "star"])
    ]

    var body: some View {
        let skin = PlayfieldSkin(model.data.commerce.equipped)
        GeometryReader { geo in
            if ScreenLayout(geo.size, typeSize) == .column {
                ScrollView {
                    VStack(alignment: .leading, spacing: Space.section) {
                        group("Controls") { controls(skin) }
                        group("Hazards") { hazards(skin) }
                        group("Octagons") { octagons }
                        group("Tips") { tips }
                    }
                    .padding(.top, Space.underBar)
                    .padding(.bottom, Space.section)
                    .screenColumn()
                }
            } else {
                WidePage(height: geo.size.height) { cards(skin) }
            }
        }
        .foregroundStyle(theme.ink)
        .background(theme.background.ignoresSafeArea())
        .navigationTitle("How to play")
        .navigationBarTitleDisplayMode(.inline)
        .trackScreen("Instructions", class: "InstructionsView")
    }

    /// Wide windows: two by two, each group under a live piece of the field that shows it.
    private func cards(_ skin: PlayfieldSkin) -> some View {
        VStack(spacing: Space.section) {
            HStack(spacing: Space.section) {
                card("Controls") { OnboardingStage(step: .move) } content: { controls(skin) }
                card("Hazards") { FieldStage(selection: skin.selection) } content: { hazards(skin, wide: true) }
            }
            HStack(spacing: Space.section) {
                card("Octagons") { pickups(skin) } content: { octagons }
                card("Tips") { LoadoutPreview(selection: skin.selection, playerRadius: evadePlayerRadius()) } content: {
                    tips
                        .padding(.horizontal, Space.item)
                        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                        .background(Theme.surface)
                }
            }
        }
    }

    private func card(_ title: String, @ViewBuilder art: () -> some View, @ViewBuilder content: () -> some View) -> some View {
        group(title) {
            art()
                .frame(minHeight: 180, maxHeight: .infinity)
                .clipped()
                .accessibilityHidden(true)
            content().frame(height: cardContent)
        }
    }

    /// Both octagons as a run draws them, twinkling unless Reduce Motion is on.
    private func pickups(_ skin: PlayfieldSkin) -> some View {
        TimelineView(.animation(paused: reduceMotion)) { context in
            Canvas { ctx, size in
                let time = context.date.timeIntervalSinceReferenceDate * 1000
                let pulse = reduceMotion ? 0 : PlayfieldSkin.pickupPulse(playTimeMs: time)
                for (index, key) in ["booster", "debuff"].enumerated() {
                    let center = Position(x: size.width * (index == 0 ? 0.25 : 0.75), y: size.height / 2)
                    skin.drawPickup(ctx, at: center, color: PlayfieldArt.palette(key)[0], pulse: pulse)
                }
            }
        }
        .background(skin.ground)
    }

    private func controls(_ skin: PlayfieldSkin) -> some View {
        HStack(spacing: Space.gutter) {
            tile("Hold") {
                ZStack {
                    Circle().stroke(theme.ink.opacity(0.6), lineWidth: 2).frame(width: 30, height: 30)
                    HazardShape(name: skin.selection.playerShape).fill(skin.player).frame(width: 14, height: 14)
                }
            }
            tile("Drag") {
                Image(systemName: "arrow.up.and.down.and.arrow.left.and.right").font(.title2.weight(.semibold))
            }
            tile("Lift ends run", tint: Theme.danger) {
                Image(systemName: "hand.raised.slash").font(.title2.weight(.semibold))
            }
        }
    }

    private func hazards(_ skin: PlayfieldSkin, wide: Bool = false) -> some View {
        VStack(spacing: Space.gutter) {
            ForEach(Array(Self.speeds.enumerated()), id: \.offset) { level, speed in
                HStack(spacing: Space.item) {
                    ForEach(Array(speed.shapes.enumerated()), id: \.offset) { index, shape in
                        HazardShape(name: shape)
                            .fill(skin.enemies[(level * 2 + index) % skin.enemies.count])
                            .frame(width: 24, height: 24)
                    }
                    if wide {
                        // The longest label sets the column, so the meters line up close to the words.
                        Text("Fastest").displayLabel().hidden()
                            .overlay(alignment: .leading) { Text(speed.label).displayLabel().fixedSize() }
                            .padding(.trailing, Space.item)
                        SpeedMeter(level: level + 1)
                        Spacer(minLength: 0)
                    } else {
                        Text(speed.label)
                            .displayLabel()
                            .frame(maxWidth: .infinity, alignment: .leading)
                        SpeedMeter(level: level + 1)
                    }
                }
                .padding(.horizontal, Space.item)
                .frame(minHeight: 48)
                .background(Theme.surface)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("\(speed.shapes.joined(separator: " and ")): \(speed.label)")
            }
        }
    }

    private var octagons: some View {
        HStack(alignment: .top, spacing: Space.gutter) {
            octagon(
                PlayfieldArt.palette("booster")[0],
                text: "+10 · Shield\n3× for 5 s",
                label: "Green octagon",
                tint: Theme.boost
            )
            octagon(
                PlayfieldArt.palette("debuff")[0],
                text: "Bigger hitbox\nfrom 30 s on",
                label: "Red octagon",
                tint: Theme.danger
            )
        }
    }

    private var tips: some View {
        VStack(alignment: .leading, spacing: Space.small) {
            tip("Stay near the centre.")
            tip("Move early, not late.")
            tip("Boxed in? Grab a shield.")
        }
    }

    private func group(_ title: String, @ViewBuilder content: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: Space.small) {
            GroupLabel(title)
            content()
        }
    }

    private func tile(_ label: String, tint: Color? = nil, @ViewBuilder icon: () -> some View) -> some View {
        VStack(spacing: Space.small) {
            icon().frame(height: 32)
            Text(label)
                .displayLabel()
                .multilineTextAlignment(.center)
                .padding(.horizontal, Space.tight)
        }
        .foregroundStyle(tint ?? theme.ink)
        .frame(maxWidth: .infinity, minHeight: 88, maxHeight: .infinity)
        .padding(.vertical, Space.small)
        .background(Theme.surface)
        .accessibilityElement(children: .combine)
    }

    private func octagon(_ color: Color, text: String, label: String, tint: Color) -> some View {
        VStack(alignment: .leading, spacing: Space.small) {
            HazardShape(name: "octagon").fill(color).frame(width: 40, height: 40)
            Text(text)
                .displayLabel()
                .foregroundStyle(tint)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .padding(Space.item)
        .background(Theme.surface)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(label): \(text.replacingOccurrences(of: "\n", with: ", "))")
    }

    private func tip(_ text: String) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: Space.small) {
            DiamondMark(size: 10)
            Text(text).font(.body)
        }
    }
}
