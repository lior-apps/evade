@testable import Evade
import XCTest

@MainActor
final class PlayfieldTests: XCTestCase {
    func testEnemySilhouettes() {
        let center = Position(x: 20, y: 20)
        let shapes: [EnemyShape] = [.circle, .hexagon, .square, .diamond, .triangle, .star]
        let paths = shapes.map { PlayfieldArt.path(String(describing: $0), center, 10) }
        for (index, path) in paths.enumerated() {
            XCTAssertTrue(path.contains(.init(x: 20, y: 20)))
            XCTAssertFalse(paths.prefix(index).contains(path))
        }
    }

    func testEquippedCosmeticsChangePaint() {
        var equipped = evadeDataFromJson(json: "").commerce.equipped
        let original = PlayfieldSkin(equipped)
        XCTAssertNil(original.glow(0))
        equipped.playerColor = "cyan"
        equipped.playerShape = "star"
        equipped.playerGlow = "pulse"
        equipped.enemyTheme = "spooky"
        equipped.backgroundTheme = "ocean"
        let skin = PlayfieldSkin(equipped)
        XCTAssertNotEqual(original.player, skin.player)
        XCTAssertNotEqual(original.ground, skin.ground)
        XCTAssertNotEqual(original.enemies, skin.enemies)
        XCTAssertNotEqual(skin.glow(0), skin.glow(1))
        XCTAssertEqual(PlayfieldArt.outlines["shape.star"]?.count, 10)
        XCTAssertEqual(PlayfieldArt.palette("trail.rainbow").count, 6)
    }
}
