import AppKitUI
import SwiftUI

/// Normalized outlines, player colors and theme palettes are shared with the Android canvas.
enum PlayfieldArt {
    static let entries: [String: String] = {
        guard let url = Bundle.main.url(forResource: "Playfield", withExtension: "properties"),
              let text = try? String(contentsOf: url, encoding: .utf8) else { return [:] }
        return Dictionary(uniqueKeysWithValues: text.split(separator: "\n").compactMap { line in
            let parts = line.split(separator: "=")
            guard parts.count == 2 else { return nil }
            return (String(parts[0]), String(parts[1]))
        })
    }()

    static let colors = entries.mapValues { line in
        line.split(separator: ",").compactMap { component -> Color? in
            guard let hex = UInt32(component, radix: 16) else { return nil }
            return Color(uiColor: UIColor(hex: hex))
        }
    }

    static let outlines = entries.filter { $0.key.hasPrefix("shape.") }.mapValues { line in
        line.split(separator: " ").compactMap { point -> CGPoint? in
            let coordinates = point.split(separator: ",").compactMap { Double($0) }
            guard coordinates.count == 2 else { return nil }
            return CGPoint(x: coordinates[0], y: coordinates[1])
        }
    }

    static func path(_ shape: String, _ center: Position, _ radius: Double) -> Path {
        var path = Path()
        if let points = outlines["shape." + shape] {
            path.addLines(points.map { CGPoint(x: center.x + radius * $0.x, y: center.y + radius * $0.y) })
            path.closeSubpath()
        } else {
            path.addEllipse(in: CGRect(x: center.x - radius, y: center.y - radius, width: 2 * radius, height: 2 * radius))
        }
        return path
    }

    static func palette(_ key: String) -> [Color] {
        guard let colors = colors[key], !colors.isEmpty else { return [.white] }
        return colors
    }
}

struct PlayfieldSkin {
    let selection: EquippedCosmetics
    let player: Color
    let enemies: [Color]
    let ground: Color

    init(_ selection: EquippedCosmetics) {
        self.selection = selection
        player = PlayfieldArt.palette("player." + selection.playerColor)[0]
        enemies = PlayfieldArt.palette("enemy." + selection.enemyTheme)
        ground = PlayfieldArt.colors["ground." + selection.backgroundTheme]?.first ?? .black
    }

    func draw(_ ctx: GraphicsContext, state: GameState?, trail: [Position], time: Double) {
        guard let state else { return }
        let radius = evadePlayerRadius() * (state.activeEffects.enlargeActive ? state.activeEffects.enlargeScale : 1)
        drawTrail(ctx, trail: trail, radius: radius)
        let enemyRadius = evadeEnemyRadius()
        for enemy in state.enemies {
            let path = PlayfieldArt.path(String(describing: enemy.shape), enemy.position, enemyRadius)
            ctx.fill(path, with: .color(enemies[Int(enemy.colorVariant) % enemies.count]))
        }
        for booster in state.boosters {
            ctx.fill(PlayfieldArt.path("octagon", booster.position, 28), with: .color(PlayfieldArt.palette("booster")[0]))
        }
        for debuff in state.debuffs {
            ctx.fill(PlayfieldArt.path("octagon", debuff.position, 28), with: .color(PlayfieldArt.palette("debuff")[0]))
        }
        let center = state.playerPosition
        let path = PlayfieldArt.path(selection.playerShape, center, radius)
        if let glow = glow(time) {
            var aura = ctx
            aura.addFilter(.blur(radius: radius * 0.4))
            aura.fill(PlayfieldArt.path(selection.playerShape, center, radius * 1.45), with: .color(glow))
        }
        ctx.fill(path, with: .color(player))
        if state.activeEffects.shieldActive {
            ctx.stroke(PlayfieldArt.path("circle", center, radius + 6), with: .color(Theme.accent), lineWidth: 3)
        }
    }

    func glow(_ time: Double) -> Color? {
        switch selection.playerGlow {
        case "constant": player.opacity(0.9)
        case "pulse": player.opacity(0.6 + 0.4 * sin(time * 5))
        case "rgb": Color(hue: (time / 3).truncatingRemainder(dividingBy: 1), saturation: 1, brightness: 1)
        default: nil
        }
    }

    private func drawTrail(_ ctx: GraphicsContext, trail: [Position], radius: Double) {
        guard selection.playerTrail != "none" else { return }
        let ghost = selection.playerTrail == "ghost"
        let colors = PlayfieldArt.colors["trail." + selection.playerTrail] ?? [player]
        for (index, point) in trail.enumerated() {
            let fraction = Double(index + 1) / Double(trail.count)
            let color = colors[min(Int(fraction * Double(colors.count)), colors.count - 1)]
            let scale = ghost ? 0.85 : (selection.playerTrail == "particle" ? 0.22 : 0.5)
            let path = PlayfieldArt.path(ghost ? selection.playerShape : "circle", point, radius * scale * fraction)
            ctx.fill(path, with: .color(color.opacity(fraction * (ghost ? 0.35 : 0.85))))
        }
    }
}
