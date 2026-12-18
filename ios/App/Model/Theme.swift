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
    /// Accent as text or a selection stroke on the ground or a surface: the yellow on dark, a dark gold that keeps
    /// 4.5:1 on bone. On the field (always dark) and as a fill, use `accent`.
    static let accentText = Color(light: 0x6B5300, dark: 0xFFD400)
    static let onAccent = Color(hex: 0x0A0A0B)
    static let danger = Color(light: 0xB3261E, dark: 0xFF6B6B)
    /// Booster green as text: the field's #64EC7A on dark, a deep green that keeps 4.5:1 on bone.
    static let boost = Color(light: 0x1E6B32, dark: 0x64EC7A)

    // The one type scale (DESIGN.md "Type"). Display roles are Barlow and scale with Dynamic Type; every sentence
    // stays SF Pro through a system text style (.body, .subheadline, .footnote).

    /// Score hero, game-over score, continue countdown.
    static let hero = Font.custom(displayFace, size: 96, relativeTo: .largeTitle)
    /// Menu wordmark, onboarding step headline, empty-state headline.
    static let headline = Font.custom(displayFace, size: 60, relativeTo: .largeTitle)
    /// Bar, sheet and dialog titles; row, pack, balance and HUD numbers.
    static let title = Font.custom(displayFace, size: 26, relativeTo: .title2)
    /// The tracked uppercase label (`.displayLabel()`): group labels, chips, tile states, button labels.
    static let label = Font.custom(displayFace, size: 17, relativeTo: .headline)
    static let labelTracking: CGFloat = 1.2
    /// Menu links and Skip.
    static let link = Font.subheadline.weight(.semibold)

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

    /// Every bar title: inline, in the display `title` token, over a transparent bar. The system bar, back button and
    /// edge swipe stay; screens set `.navigationBarTitleDisplayMode(.inline)`.
    @MainActor static func styleNavigationTitles() {
        guard let face = UIFont(name: displayFace, size: 26) else { return }
        let look = UINavigationBarAppearance()
        look.configureWithTransparentBackground()
        look.titleTextAttributes = [.font: UIFontMetrics(forTextStyle: .title2).scaledFont(for: face)]
        let bar = UINavigationBar.appearance()
        bar.standardAppearance = look
        bar.scrollEdgeAppearance = look
        bar.compactAppearance = look
    }
}

/// Spacing and shape (DESIGN.md "Space and shape"). Every corner is square.
enum Space {
    static let margin: CGFloat = 24
    /// Readable column; on iPad the column centres.
    static let content: CGFloat = 600
    static let section: CGFloat = 28
    static let item: CGFloat = 16
    static let small: CGFloat = 10
    static let gutter: CGFloat = 6
    /// Text stacked under text inside one row or tile (name over state, number over caption).
    static let tight: CGFloat = 4
}

/// Art aspect ratios (DESIGN.md "Art"): banner 5:2, onboarding stage 4:3, shop tile 3:2.
enum Art {
    static let banner: CGFloat = 5 / 2
    static let stage: CGFloat = 4 / 3
    static let tile: CGFloat = 3 / 2
}

extension View {
    /// The tracked uppercase Barlow label.
    func displayLabel() -> some View {
        font(Theme.label).tracking(Theme.labelTracking).textCase(.uppercase)
    }

    /// The screen column: readable width, centred, with the screen margin.
    func screenColumn() -> some View {
        frame(maxWidth: Space.content, alignment: .leading)
            .padding(.horizontal, Space.margin)
            .frame(maxWidth: .infinity)
    }
}

private extension Color {
    init(hex: UInt32) {
        self.init(uiColor: UIColor(hex: hex))
    }
}
