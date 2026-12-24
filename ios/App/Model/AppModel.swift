import AppKitCore
import AppKitUI
import Foundation
import Observation

/// Holds core `AppData`, persists it, and exposes settings the menus edit.
@MainActor
@Observable
final class AppModel {
    enum Destination: String {
        case play
        case settings

        init?(url: URL) {
            guard url.scheme == "evade", let host = url.host else { return nil }
            self.init(rawValue: host)
        }
    }

    var destination: Destination?
    private(set) var data: AppData
    private let persistence: Persistence
    private var accountSync: EvadeAccountSync?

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

    func bindAccountSync(_ sync: EvadeAccountSync) {
        accountSync = sync
    }

    var balance: Int64 { data.commerce.balance }
    var bestScore: Int64 { data.highscores.first?.score ?? 0 }

    var handedness: String {
        get { data.settings.handedness }
        set {
            data.settings.handedness = newValue
            putSetting("handedness")
        }
    }

    var musicEnabled: Bool {
        get { data.settings.musicEnabled }
        set {
            data.settings.musicEnabled = newValue
            putSetting("musicEnabled")
        }
    }

    var soundtrack: String {
        get { data.settings.soundtrack }
        set {
            data.settings.soundtrack = newValue
            putSetting("soundtrack")
        }
    }

    var sfxEnabled: Bool {
        get { data.settings.sfxEnabled }
        set {
            data.settings.sfxEnabled = newValue
            putSetting("sfxEnabled")
        }
    }

    var hapticsEnabled: Bool {
        get { data.settings.hapticsEnabled }
        set {
            data.settings.hapticsEnabled = newValue
            putSetting("hapticsEnabled")
        }
    }

    var highscores: [HighscoreEntry] { data.highscores }

    func persist() {
        persistence.save(data)
    }

    func replace(_ data: AppData) {
        self.data = data
        let appearance = Appearance.from(wire: data.settings.appearance)
        // Its didSet persists; assigning it unchanged wrote evade.json a second time on every replace.
        if appearance != self.appearance { self.appearance = appearance } else { persist() }
    }

    /// Credit a RevenueCat / StoreKit consumable once by transaction id.
    @discardableResult
    func applyPurchaseGrant(id: String, shards: Int64) -> Int64 {
        let result = evadeApplyPurchaseGrant(data: data, grantId: id, shards: shards)
        replace(result.data)
        accountSync?.noteLocalChange()
        return result.credited
    }

    /// Credit diamonds earned from a finished run and mirror the score into sync records.
    @discardableResult
    func grantScoreShards(score: Int64, txId: String, dateISO: String) -> Int64 {
        let now = UInt64(Date().timeIntervalSince1970 * 1000)
        var next = evadePutScore(data: data, score: score, dateIso: dateISO, nowMs: now)
        let amount = evadeShardsFromScore(score: score)
        if amount > 0 { next = evadeAddShards(data: next, amount: amount, source: "score", txId: txId) }
        // One save and one observation change while the game-over sheet comes up.
        replace(next)
        accountSync?.noteLocalChange()
        return amount
    }

    /// UI-test fixture (`-uitest -scores_fixture seeded`): four past runs so High scores, the menu and the shop show
    /// data in captures. Fixed tx ids keep it idempotent; it never runs outside offline UI tests.
    func seedScoresFixture() {
        guard data.highscores.isEmpty else { return }
        for (index, score) in [Int64(1840), 1325, 960, 410].enumerated() {
            let date = Date().addingTimeInterval(-Double(index + 1) * 86400).ISO8601Format()
            grantScoreShards(score: score, txId: "tx:fixture:score-\(index)", dateISO: date)
        }
    }

    func buyCosmetic(category: CosmeticCategory, id: String) -> Bool {
        let now = UInt64(Date().timeIntervalSince1970 * 1000)
        let tx = "tx:cosmetic:\(category)-\(id)-\(now)"
        let result = evadeBuyCosmetic(data: data, category: category, id: id, txId: tx, nowMs: now)
        replace(result.data)
        if result.bought { accountSync?.noteLocalChange() }
        return result.bought
    }

    func equipCosmetic(category: CosmeticCategory, id: String) {
        let now = UInt64(Date().timeIntervalSince1970 * 1000)
        replace(evadeEquipCosmetic(data: data, category: category, id: id, nowMs: now))
        accountSync?.noteLocalChange()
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
        // Reset must beat previously synced scores and settings without touching purchase records.
        let now = UInt64(Date().timeIntervalSince1970 * 1000)
        let captured = evadeCaptureProgress(data: data, nowMs: now)
        let deleted = captured.commerce.records.compactMap { record -> Record? in
            guard !record.deleted, record.id.hasPrefix("score:") || record.id.hasPrefix("setting:") else { return nil }
            let stamp = max(now, min(record.updatedAtMs, UInt64.max - 1) + 1)
            return Record(id: record.id, updatedAtMs: stamp, deleted: true, payload: "")
        }
        replace(evadeApplySyncRecords(data: evadeResetProgress(data: captured), remote: deleted))
        accountSync?.noteLocalChange()
    }

    private func putSetting(_ key: String) {
        let now = UInt64(Date().timeIntervalSince1970 * 1000)
        replace(evadePutSetting(data: data, key: key, nowMs: now))
        accountSync?.noteLocalChange()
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
