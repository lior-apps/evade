import AppKitCore
import AppKitUI
import Foundation
import Observation

/// Holds core `AppData`, persists it, and exposes settings the menus edit.
@MainActor
@Observable
final class AppModel {
    private(set) var data: AppData
    private let persistence: Persistence

    var appearance: Appearance {
        didSet {
            data.settings.appearance = appearance.wire
            persist()
        }
    }

    init(persistence: Persistence = .standard) {
        self.persistence = persistence
        let loaded = persistence.load()
        data = loaded
        appearance = Appearance.from(wire: loaded.settings.appearance)
    }

    var balance: Int64 { data.commerce.balance }
    var bestScore: Int64 { data.highscores.first?.score ?? 0 }

    var handedness: String {
        get { data.settings.handedness }
        set {
            data.settings.handedness = newValue
            persist()
        }
    }

    var musicEnabled: Bool {
        get { data.settings.musicEnabled }
        set {
            data.settings.musicEnabled = newValue
            persist()
        }
    }

    var soundtrack: String {
        get { data.settings.soundtrack }
        set {
            data.settings.soundtrack = newValue
            persist()
        }
    }

    var sfxEnabled: Bool {
        get { data.settings.sfxEnabled }
        set {
            data.settings.sfxEnabled = newValue
            persist()
        }
    }

    var hapticsEnabled: Bool {
        get { data.settings.hapticsEnabled }
        set {
            data.settings.hapticsEnabled = newValue
            persist()
        }
    }

    var highscores: [HighscoreEntry] { data.highscores }

    func persist() {
        persistence.save(data)
    }

    func replace(_ data: AppData) {
        self.data = data
        persist()
    }

    /// Credit a RevenueCat / StoreKit consumable once by transaction id.
    @discardableResult
    func applyPurchaseGrant(id: String, shards: Int64) -> Int64 {
        let result = evadeApplyPurchaseGrant(data: data, grantId: id, shards: shards)
        replace(result.data)
        return result.credited
    }

    /// Credit diamonds earned from a finished run.
    @discardableResult
    func grantScoreShards(score: Int64, txId: String) -> Int64 {
        let amount = evadeShardsFromScore(score: score)
        guard amount > 0 else { return 0 }
        replace(evadeAddShards(data: data, amount: amount, source: "score", txId: txId))
        return amount
    }

    func buyCosmetic(category: CosmeticCategory, id: String) -> Bool {
        let now = UInt64(Date().timeIntervalSince1970 * 1000)
        let tx = "tx:cosmetic:\(category)-\(id)-\(now)"
        let result = evadeBuyCosmetic(data: data, category: category, id: id, txId: tx, nowMs: now)
        replace(result.data)
        return result.bought
    }

    func equipCosmetic(category: CosmeticCategory, id: String) {
        let now = UInt64(Date().timeIntervalSince1970 * 1000)
        replace(evadeEquipCosmetic(data: data, category: category, id: id, nowMs: now))
    }

    func isOwned(category: CosmeticCategory, id: String) -> Bool {
        ownedList(category).contains(id)
    }

    func equippedId(category: CosmeticCategory) -> String {
        let equipped = data.commerce.equipped
        switch category {
        case .playerColor: return equipped.playerColor
        case .playerShape: return equipped.playerShape
        case .playerTrail: return equipped.playerTrail
        case .playerGlow: return equipped.playerGlow
        case .enemyTheme: return equipped.enemyTheme
        case .backgroundTheme: return equipped.backgroundTheme
        }
    }

    func resetProgress() {
        let keptCommerce = data.commerce
        var next = evadeResetProgress(data: data)
        next.commerce = keptCommerce
        appearance = Appearance.from(wire: next.settings.appearance)
        replace(next)
    }

    private func ownedList(_ category: CosmeticCategory) -> [String] {
        let owned = data.commerce.owned
        switch category {
        case .playerColor: return owned.playerColor
        case .playerShape: return owned.playerShape
        case .playerTrail: return owned.playerTrail
        case .playerGlow: return owned.playerGlow
        case .enemyTheme: return owned.enemyTheme
        case .backgroundTheme: return owned.backgroundTheme
        }
    }
}

private extension Appearance {
    var wire: String {
        switch self {
        case .system: "system"
        case .light: "light"
        case .dark: "dark"
        }
    }

    static func from(wire: String) -> Appearance {
        switch wire.lowercased() {
        case "light": .light
        case "system": .system
        default: .dark
        }
    }
}
