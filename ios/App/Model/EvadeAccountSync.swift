import AppKitCore
import AppKitShell
import Foundation

/// Syncs commerce records under `users/{uid}/evade/state/records/{id}` (Evade 1.x path).
@MainActor
final class EvadeAccountSync: AccountSyncing {
    private let model: AppModel
    private weak var accounts: Accounts?
    private weak var iCloud: ICloudSync?

    let syncs = "scores, diamonds, cosmetics and settings"
    var collections: [String] { ["records"] }

    init(model: AppModel) {
        self.model = model
    }

    func attach(accounts: Accounts?, iCloud: ICloudSync) {
        self.iCloud = iCloud
        self.accounts = accounts
    }

    func loadLocal(collection _: String) async -> [Record] {
        let now = UInt64(Date().timeIntervalSince1970 * 1000)
        model.replace(evadeCaptureProgress(data: model.data, nowMs: now))
        return model.data.commerce.records
    }

    func applyLocal(collection _: String, records: [Record]) async {
        guard !records.isEmpty else { return }
        model.replace(evadeApplySyncRecords(data: model.data, remote: records))
    }

    func noteLocalChange() {
        iCloud?.schedule()
        accounts?.localChanged()
    }
}
