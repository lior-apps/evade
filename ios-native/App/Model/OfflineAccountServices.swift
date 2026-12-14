import AppKitCore
import AppKitShell
import Foundation

/// No-op auth/remote for UI tests and offline launches (Firebase is not configured then).
@MainActor
final class OfflineAccountAuth: AccountAuthServing {
    func currentSession() async -> AccountSession? { nil }
    func signIn(provider _: SignInProvider) async throws -> AccountSession { throw CancellationError() }
    func link(provider _: SignInProvider) async throws -> AccountSession { throw CancellationError() }
    func signOut() async throws {}
    func deleteUser() async throws {}
    func revokeAppleToken() async throws {}
}

@MainActor
final class OfflineAccountRemote: AccountRemoteServing {
    func fetch(uid _: String, slug _: String, collection _: String) async throws -> [Record] { [] }
    func upload(uid _: String, slug _: String, collection _: String, records _: [Record]) async throws {}
    func deleteSubtree(uid _: String, slug _: String) async throws {}
}
