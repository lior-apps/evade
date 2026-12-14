import SwiftUI

/// Slice 4 stub. Slice 5 replaces this with the Canvas playfield.
struct PlayStubView: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.shellTheme) private var theme

    var body: some View {
        VStack(spacing: 24) {
            Text("Playfield coming soon")
                .font(theme.display(.title, size: 28))
                .foregroundStyle(theme.ink)
            Text("The arcade loop lives in evade_core. Slice 5 draws it and wires touch.")
                .font(.subheadline)
                .foregroundStyle(theme.inkSecondary)
                .multilineTextAlignment(.center)
                .padding(.horizontal)
            Button("Back") { dismiss() }
                .buttonStyle(.borderedProminent)
                .tint(Theme.accent)
                .foregroundStyle(Theme.onAccent)
                .accessibilityIdentifier("play.back")
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(theme.background.ignoresSafeArea())
        .navigationTitle("Play")
        .navigationBarTitleDisplayMode(.inline)
        .trackScreen("Play", class: "PlayStubView")
    }
}
