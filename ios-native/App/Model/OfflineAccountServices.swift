import AppKitCore
import AppKitShell
import Foundation

/// No-op auth/remote for UI tests and offline launches (Firebase is not configured then).
/// `-account_fixture signed-in` (or `-seed-legacy-fixtures`) restores a fake session so
/// AsInstalled can prove account UI survives the Expo → native upgrade.
@MainActor
final class OfflineAccountAuth: AccountAuthServing {
    func currentSession() async -> AccountSession? {
        guard Self.fixtureSignedIn else { return nil }
        return AccountSession(uid: "uitest-uid", providers: [.apple])
    }

    func signIn(provider _: SignInProvider) async throws -> AccountSession { throw CancellationError() }
    func link(provider _: SignInProvider) async throws -> AccountSession { throw CancellationError() }
    func signOut() async throws {}
    func deleteUser() async throws {}
    func revokeAppleToken() async throws {}

    private static var fixtureSignedIn: Bool {
        let args = CommandLine.arguments
        let env = ProcessInfo.processInfo.environment
        if env["account_fixture"] == "signed-in" { return true }
        if args.contains("-seed-legacy-fixtures") { return true }
        guard let index = args.firstIndex(of: "-account_fixture") else { return false }
        return args.dropFirst(index + 1).first == "signed-in"
    }
}

@MainActor
final class OfflineAccountRemote: AccountRemoteServing {
    func fetch(uid _: String, slug _: String, collection _: String) async throws -> [Record] { [] }
    func upload(uid _: String, slug _: String, collection _: String, records _: [Record]) async throws {}
    func deleteSubtree(uid _: String, slug _: String) async throws {}
}
