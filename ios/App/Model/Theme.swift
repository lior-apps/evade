import AppKitUI
import SwiftUI

/// Evade hazard-field palette (`design/tokens.json`).
enum Theme {
    static let ground = Color(light: 0xEDEDE6, dark: 0x0A0A0B)
    static let surface = Color(light: 0xE0E0D7, dark: 0x151516)
    static let ink = Color(light: 0x0A0A0B, dark: 0xEDEDE6)
    static let muted = Color(light: 0x494943, dark: 0xA8A8A1)
    /// Bone type on the field, which stays dark in both appearances.
    static let bone = Color(hex: 0xEDEDE6)
    static let displayFace = "BarlowCondensed-Bold"
    static let accent = Color(hex: 0xFFD400)
    static let onAccent = Color(hex: 0x0A0A0B)
    static let danger = Color(light: 0xB3261E, dark: 0xFF6B6B)
    /// Booster green as text: the field's #64EC7A on dark, a deep green that keeps 4.5:1 on bone.
    static let boost = Color(light: 0x1E6B32, dark: 0x64EC7A)

    static var shell: ShellTheme {
        var theme = ShellTheme(
            surfaces: (ground, surface),
            ink: (ink, muted),
            rule: muted.opacity(0.4),
            accent: accent,
            button: (accent, onAccent),
            sale: (onAccent, accent.opacity(0.35))
        )
        theme.displayFamily = displayFace
        return theme
    }

    /// Navigation titles in the display face, scaled with Dynamic Type; the system bar, back button and edge swipe stay.
    @MainActor static func styleNavigationTitles() {
        guard let face = UIFont(name: displayFace, size: 44) else { return }
        let bar = UINavigationBar.appearance()
        bar.largeTitleTextAttributes = [.font: UIFontMetrics(forTextStyle: .largeTitle).scaledFont(for: face)]
        bar.titleTextAttributes = [.font: UIFontMetrics(forTextStyle: .headline).scaledFont(for: face.withSize(22))]
    }
}

private extension Color {
    init(hex: UInt32) {
        self.init(uiColor: UIColor(hex: hex))
    }
}
