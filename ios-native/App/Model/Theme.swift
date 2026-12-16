import AppKitUI
import SwiftUI

/// Evade hazard-field palette (`design/tokens.json`).
enum Theme {
    static let ground = Color(light: 0xEDEDE6, dark: 0x0A0A0B)
    static let surface = Color(light: 0xE0E0D7, dark: 0x151516)
    static let ink = Color(light: 0x0A0A0B, dark: 0xEDEDE6)
    static let muted = Color(light: 0x494943, dark: 0xA8A8A1)
    static let accent = Color(hex: 0xFFD400)
    static let onAccent = Color(hex: 0x0A0A0B)
    static let danger = Color(light: 0xB3261E, dark: 0xFF6B6B)

    static var shell: ShellTheme {
        var theme = ShellTheme(
            surfaces: (ground, surface),
            ink: (ink, muted),
            rule: muted.opacity(0.4),
            accent: accent,
            button: (accent, onAccent),
            sale: (onAccent, accent.opacity(0.35))
        )
        theme.displayFamily = "BarlowCondensed-Bold"
        return theme
    }
}

private extension Color {
    init(hex: UInt32) {
        self.init(uiColor: UIColor(hex: hex))
    }
}
