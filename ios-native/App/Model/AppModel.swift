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
