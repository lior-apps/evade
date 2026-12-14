import SwiftUI

struct InstructionsView: View {
    @Environment(\.shellTheme) private var theme

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Hold your finger on the field. Lift and you are out.")
                Text("Dodge the drifting hazards. Close dodges score style.")
                Text("Grab plus, shield and multiplier boosters. Avoid the enlarge debuff.")
                Text("After a hit, one rewarded continue can save the run.")
            }
            .font(.body)
            .foregroundStyle(theme.ink)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(24)
        }
        .background(theme.background.ignoresSafeArea())
        .navigationTitle("How to play")
        .navigationBarTitleDisplayMode(.inline)
        .trackScreen("Instructions", class: "InstructionsView")
    }
}
