package com.liorpolak.evade

import com.liorpolak.appkit.AccountAuthServing
import com.liorpolak.appkit.AccountRemoteServing
import com.liorpolak.appkit.AccountSignInCancelled
import uniffi.app_kit.AccountSession
import uniffi.app_kit.Record
import uniffi.app_kit.SignInProvider

/**
 * Offline auth for Maestro / UI tests (mirrors iOS OfflineAccountAuth).
 * `account_fixture=signed-in` restores a fake session without Firebase.
 */
class OfflineAccountAuth(
    private val fixtureSignedIn: Boolean,
) : AccountAuthServing {
    override suspend fun currentSession(): AccountSession? =
        if (fixtureSignedIn) {
            AccountSession(uid = "uitest-uid", providers = listOf(SignInProvider.GOOGLE))
        } else {
            null
        }

    override suspend fun signIn(provider: SignInProvider): AccountSession = throw AccountSignInCancelled()

    override suspend fun link(provider: SignInProvider): AccountSession = throw AccountSignInCancelled()

    override suspend fun signOut() {}

    override suspend fun deleteUser() {}

    override suspend fun revokeAppleToken() {}
}

class OfflineAccountRemote : AccountRemoteServing {
    override suspend fun fetch(
        uid: String,
        slug: String,
        collection: String,
    ): List<Record> = emptyList()

    override suspend fun upload(
        uid: String,
        slug: String,
        collection: String,
        records: List<Record>,
    ) {}

    override suspend fun deleteSubtree(
        uid: String,
        slug: String,
    ) {}
}
