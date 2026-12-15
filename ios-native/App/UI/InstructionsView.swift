import AppKitUI
import SwiftUI

struct InstructionsView: View {
    @Environment(\.shellTheme) private var theme

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                block(
                    "Goal",
                    "Survive as long as possible by evading enemies."
                )
                block(
                    "Controls",
                    "Hold and drag to move. Lifting your finger ends the run."
                )
                block(
                    "Enemies",
                    "Circles and hexagons are slow. Squares and diamonds move faster. Triangles and stars are fastest."
                )
                block(
                    "Boosters",
                    """
                    Green octagons appear periodically. Collect them for power-ups: \
                    +10 bonus points, shield to survive one hit, and 3x score for 5 seconds.
                    """
                )
                block(
                    "Debuffs",
                    """
                    Red octagons appear after 30 seconds. Avoid them or your hitbox enlarges \
                    for 3 seconds.
                    """
                )
                block(
                    "Tips",
                    """
                    Stay near the center for more escape routes. Move away before hazards \
                    reach you. Prioritize shield boosters when surrounded. Dodge more shapes \
                    to earn more points.
                    """
                )
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(24)
        }
        .background(theme.background.ignoresSafeArea())
        .navigationTitle("How to play")
        .navigationBarTitleDisplayMode(.inline)
        .trackScreen("Instructions", class: "InstructionsView")
    }

    private func block(_ title: String, _ body: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title).font(.headline).foregroundStyle(theme.ink)
            Text(body).font(.body).foregroundStyle(theme.inkSecondary)
        }
    }
}
