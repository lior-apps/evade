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
    /// Sheet and dialog titles; row, pack, balance and HUD numbers.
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

    /// The inline bar title: the display face at 17 pt, scaled with `.headline`.
    static let barTitleSize: CGFloat = 17

    /// Styles the bar once UIKit has launched. Set straight from `App.init`, it left the AccentColor asset at
    /// system blue.
    static func styleNavigationBarAfterLaunch() {
        _ = NotificationCenter.default.addObserver(
            forName: UIApplication.didFinishLaunchingNotification,
            object: nil,
            queue: .main
        ) { _ in
            MainActor.assumeIsolated { styleNavigationBar() }
        }
    }

    /// Every bar: the screen ground behind an inline title in the display face, no hairline. The system bar, back
    /// button and edge swipe stay; screens set `.navigationBarTitleDisplayMode(.inline)`.
    @MainActor static func styleNavigationBar() {
        let face = UIFont(name: displayFace, size: barTitleSize) ?? .systemFont(ofSize: barTitleSize, weight: .bold)
        let look = UINavigationBarAppearance()
        look.configureWithTransparentBackground()
        look.backgroundColor = UIColor(ground)
        look.shadowColor = .clear
        look.titleTextAttributes = [
            .font: UIFontMetrics(forTextStyle: .headline).scaledFont(for: face),
            .foregroundColor: UIColor(ink)
        ]
        let bar = UINavigationBar.appearance()
        bar.standardAppearance = look
        bar.scrollEdgeAppearance = look
        bar.compactAppearance = look
        bar.compactScrollEdgeAppearance = look
    }
}

/// Spacing and shape (DESIGN.md "Space and shape"). Every corner is square.
enum Space {
    static let margin: CGFloat = 24
    /// First content under the system bar.
    static let underBar: CGFloat = 8
    /// Readable column; on iPad the column centres.
    static let content: CGFloat = 600
    /// Side margin and gap between columns once a screen leaves the phone column (`ScreenLayout`).
    static let wide: CGFloat = 40
    /// The column of text and buttons beside a field.
    static let aside: CGFloat = 380
    static let section: CGFloat = 28
    static let item: CGFloat = 16
    static let small: CGFloat = 10
    static let gutter: CGFloat = 6
    /// Text stacked under text inside one row or tile (name over state, number over caption).
    static let tight: CGFloat = 4
}

/// Art aspect ratios (DESIGN.md "Art"): banner 5:2, onboarding stage 4:3 (16:9 over its words in a wide window),
/// shop tile 3:2.
enum Art {
    static let banner: CGFloat = 5 / 2
    static let stage: CGFloat = 4 / 3
    static let wideStage: CGFloat = 16 / 9
    static let tile: CGFloat = 3 / 2
}

/// How a screen fills its window, by measured size: the phone column, a field over the content, or a field beside it.
/// Short windows and accessibility type sizes keep the column.
enum ScreenLayout {
    case column, stacked, side

    init(_ size: CGSize, _ type: DynamicTypeSize) {
        if size.width < 700 || size.height < 560 || type.isAccessibilitySize {
            self = .column
        } else {
            self = size.width >= 900 && size.width > size.height ? .side : .stacked
        }
    }
}

/// A page that fills a wide window and scrolls only when the window is too short for it.
struct WidePage<Content: View>: View {
    let height: CGFloat
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            content
                .padding(.horizontal, Space.wide)
                .padding(.top, Space.underBar)
                .padding(.bottom, Space.item)
                .frame(maxWidth: .infinity, minHeight: height)
        }
        .scrollBounceBehavior(.basedOnSize)
    }
}

extension GeometryProxy {
    /// What a resized iPad window's own controls take of the top leading corner. A bar avoids them by itself; the
    /// screens without one inset their top row.
    var windowControls: CGSize {
        if #available(iOS 26, *) { containerCornerInsets.topLeading } else { .zero }
    }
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
