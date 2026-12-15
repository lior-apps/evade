import AppKitCore
import AppKitShell
import Foundation

/// One `evade.json` in Application Support. Runs the AsyncStorage migrator once when the file is missing.
struct Persistence {
    let url: URL

    static var standard: Persistence {
        let directory = URL.applicationSupportDirectory
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        return Persistence(url: directory.appending(path: "evade.json"))
    }

    var nativeExists: Bool { FileManager.default.fileExists(atPath: url.path) }

    func load() -> AppData {
        // AsInstalled / Maestro: plant Expo 1.0.0 AsyncStorage shape, then migrate once.
        if CommandLine.arguments.contains("-seed-legacy-fixtures") {
            LegacyStore.seedMigratorFixtures()
        }
        if nativeExists {
            return evadeDataFromJson(json: (try? String(contentsOf: url, encoding: .utf8)) ?? "")
        }
        let legacy = LegacyStore.read()
        let flags = evadeDefaultFlags()
        if evadeShouldMigrate(nativeExists: false, legacy: legacy) {
            let result = evadeMigrate(legacy: legacy, nativeJson: nil, flags: flags)
            if result.warnings.isEmpty { save(result.data) }
            if result.ran {
                UserDefaults.standard.set(monetizationToJson(state: result.monetization), forKey: Monetization.stateKey)
            }
            return result.data
        }
        return evadeDataFromJson(json: "")
    }

    func save(_ value: AppData) {
        let data = Data(evadeDataToJson(data: value).utf8)
        try? data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    func reset() { try? FileManager.default.removeItem(at: url) }
}
