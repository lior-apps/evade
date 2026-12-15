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
                    """
                    Hold and drag to move. Lifting your finger ends the run. \
                    Keyboard arrows or WASD move. Space or Enter starts the run. \
                    Escape ends the run. Controllers use the left stick or direction pad. \
                    Press A to start or B to end.
                    """
                )
                block(
                    "Enemies",
                    "Shape shows speed. Colors warm as shapes age. Dodge until they leave the screen."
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
                    Stay near the center for more escape routes. Yellow enemies are about to \
                    disappear. Prioritize shield boosters when surrounded. Dodge more shapes \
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
