package com.liorpolak.evade

import com.liorpolak.appkit.AccountAuthServing
import com.liorpolak.appkit.OfflineAccounts
import uniffi.app_kit.AccountSession
import uniffi.app_kit.SignInProvider

/**
 * `account_fixture=signed-in` restores a fake session without Firebase.
 */
class OfflineAccountAuth(
    private val fixtureSignedIn: Boolean,
) : AccountAuthServing by OfflineAccounts {
    override suspend fun currentSession(): AccountSession? =
        if (fixtureSignedIn) {
            AccountSession(uid = "uitest-uid", providers = listOf(SignInProvider.GOOGLE))
        } else {
            null
        }
}
