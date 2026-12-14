import Foundation

/// Reads Zustand persist blobs left by the Expo app under the same bundle id.
enum LegacyStore {
    private static let keys = [
        "evade-commerce",
        "evade-settings",
        "evade-highscores",
        "evade-purchases",
        "evade-run-ad-policy"
    ]

    static func read() -> LegacyKeys {
        let values = loadManifest()
        return LegacyKeys(
            commerce: values["evade-commerce"],
            settings: values["evade-settings"],
            highscores: values["evade-highscores"],
            purchases: values["evade-purchases"],
            runAdPolicy: values["evade-run-ad-policy"]
        )
    }

    /// Writes Expo 1.0.0-shaped AsyncStorage keys (migrator fixtures) and removes `evade.json`
    /// so the next `Persistence.load` runs the one-shot migrator. Used by AsInstalled UI tests.
    static func seedMigratorFixtures() {
        let fm = FileManager.default
        let support = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
            ?? fm.temporaryDirectory
        try? fm.createDirectory(at: support, withIntermediateDirectories: true)
        try? fm.removeItem(at: support.appendingPathComponent("evade.json"))

        let storage = support.appendingPathComponent("RCTAsyncLocalStorage_V1")
        try? fm.createDirectory(at: storage, withIntermediateDirectories: true)
        let manifest = storage.appendingPathComponent("manifest.json")
        guard let payload = bundledFixtures() else { return }
        if let data = try? JSONSerialization.data(withJSONObject: payload) {
            try? data.write(to: manifest, options: .atomic)
        }
    }

    /// AsyncStorage v1 stores a `manifest.json` of key → value under Application Support.
    private static func loadManifest() -> [String: String] {
        let fm = FileManager.default
        let roots = [
            fm.urls(for: .applicationSupportDirectory, in: .userDomainMask).first,
            fm.urls(for: .documentDirectory, in: .userDomainMask).first
        ].compactMap(\.self)
        for root in roots {
            for name in ["RCTAsyncLocalStorage_V1", "RCTAsyncLocalStorage"] {
                let manifest = root.appendingPathComponent(name).appendingPathComponent("manifest.json")
                if let data = try? Data(contentsOf: manifest),
                   let json = try? JSONSerialization.jsonObject(with: data) as? [String: String] {
                    return json.filter { keys.contains($0.key) }
                }
            }
        }
        return [:]
    }

    /// Expo 1.0.0 wire-shape fixtures from `Resources/legacy-migrator-fixtures.json`.
    private static func bundledFixtures() -> [String: String]? {
        guard let url = Bundle.main.url(forResource: "legacy-migrator-fixtures", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: String]
        else { return nil }
        return json.filter { keys.contains($0.key) }
    }
}
