import AppKitUI
import SwiftUI

/// How to play as a field guide: the game's own shapes carry it, words are cut to labels.
struct InstructionsView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.shellTheme) private var theme

    private static let speeds: [(label: String, shapes: [String])] = [
        ("Slow", ["circle", "hexagon"]),
        ("Fast", ["square", "diamond"]),
        ("Fastest", ["triangle", "star"])
    ]

    var body: some View {
        let skin = PlayfieldSkin(model.data.commerce.equipped)
        ScrollView {
            VStack(alignment: .leading, spacing: Space.section) {
                group("Controls") {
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

                group("Hazards") {
                    VStack(spacing: Space.gutter) {
                        ForEach(Array(Self.speeds.enumerated()), id: \.offset) { level, speed in
                            HStack(spacing: Space.item) {
                                ForEach(Array(speed.shapes.enumerated()), id: \.offset) { index, shape in
                                    HazardShape(name: shape)
                                        .fill(skin.enemies[(level * 2 + index) % skin.enemies.count])
                                        .frame(width: 24, height: 24)
                                }
                                Text(speed.label)
                                    .displayLabel()
                                    .frame(maxWidth: .infinity, alignment: .leading)
                                SpeedMeter(level: level + 1)
                            }
                            .padding(.horizontal, Space.item)
                            .frame(minHeight: 48)
                            .background(Theme.surface)
                            .accessibilityElement(children: .ignore)
                            .accessibilityLabel("\(speed.shapes.joined(separator: " and ")): \(speed.label)")
                        }
                    }
                }

                group("Octagons") {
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

                group("Tips") {
                    VStack(alignment: .leading, spacing: Space.small) {
                        tip("Stay near the centre.")
                        tip("Move early, not late.")
                        tip("Boxed in? Grab a shield.")
                    }
                }
            }
            .padding(.top, Space.underBar)
            .padding(.bottom, Space.section)
            .screenColumn()
        }
        .foregroundStyle(theme.ink)
        .background(theme.background.ignoresSafeArea())
        .navigationTitle("How to play")
        .navigationBarTitleDisplayMode(.inline)
        .trackScreen("Instructions", class: "InstructionsView")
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
        }
        .foregroundStyle(tint ?? theme.ink)
        .frame(maxWidth: .infinity, minHeight: 88)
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
        .frame(maxWidth: .infinity, alignment: .leading)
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
