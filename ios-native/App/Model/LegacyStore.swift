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
}
