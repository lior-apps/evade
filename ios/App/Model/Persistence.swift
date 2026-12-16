import Foundation

struct Persistence {
    let url: URL

    static var standard: Persistence {
        let directory = URL.applicationSupportDirectory
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        return Persistence(url: directory.appending(path: "evade.json"))
    }

    func load() -> AppData {
        let json = try? String(contentsOf: url, encoding: .utf8)
        return evadeDataFromJson(json: json ?? "{}")
    }

    func save(_ value: AppData) {
        let data = Data(evadeDataToJson(data: value).utf8)
        try? data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
}
