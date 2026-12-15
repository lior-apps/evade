import CryptoKit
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

        let storage = bundleStorage.appending(path: "RCTAsyncLocalStorage_V1")
        try? fm.createDirectory(at: storage, withIntermediateDirectories: true)
        let manifest = storage.appending(path: "manifest.json")
        guard let payload = bundledFixtures(), let commerce = payload["evade-commerce"] else { return }
        var values: [String: String?] = payload
        values.updateValue(nil, forKey: "evade-commerce")
        let file = storage.appending(path: "0f3fc0f33eee1e103e0b168f0e636e4c")
        try? commerce.write(to: file, atomically: true, encoding: .utf8)
        if let data = try? JSONEncoder().encode(values) {
            try? data.write(to: manifest, options: .atomic)
        }
    }

    private static var bundleStorage: URL {
        URL.applicationSupportDirectory.appending(path: Bundle.main.bundleIdentifier ?? "com.liorpolak.evade")
    }

    private static func loadManifest() -> [String: String] {
        for root in [bundleStorage, URL.applicationSupportDirectory, URL.documentsDirectory] {
            for name in ["RCTAsyncLocalStorage_V1", "RNCAsyncLocalStorage_V1", "RCTAsyncLocalStorage"] {
                let storage = root.appending(path: name)
                guard let data = try? Data(contentsOf: storage.appending(path: "manifest.json")),
                      let json = try? JSONDecoder().decode([String: String?].self, from: data) else { continue }
                var values: [String: String] = [:]
                for (key, value) in json where keys.contains(key) {
                    if let value {
                        values[key] = value
                    } else {
                        // AsyncStorage stores large values under the MD5 of their key.
                        let filename = Insecure.MD5.hash(data: Data(key.utf8)).map { String(format: "%02x", $0) }.joined()
                        values[key] = try? String(contentsOf: storage.appending(path: filename), encoding: .utf8)
                    }
                }
                if !values.isEmpty { return values }
            }
        }
        return [:]
    }

    /// Expo 1.0.0 wire-shape fixtures from `Resources/legacy-migrator-fixtures.json`.
    private static func bundledFixtures() -> [String: String]? {
        guard let url = Bundle.main.url(forResource: "legacy-migrator-fixtures", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let json = try? JSONDecoder().decode([String: String].self, from: data)
        else { return nil }
        return json.filter { keys.contains($0.key) }
    }
}
