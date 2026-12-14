package com.liorpolak.evade

import android.app.Activity
import android.app.Application
import com.liorpolak.appkit.Accounts
import com.liorpolak.appkit.AccountsConfig
import com.liorpolak.appkit.AdFormat
import com.liorpolak.appkit.AdUnits
import com.liorpolak.appkit.AppInfo
import com.liorpolak.appkit.AppShell
import com.liorpolak.appkit.FirebaseAccountAuth
import com.liorpolak.appkit.FirebaseAccountRemote
import com.liorpolak.appkit.LaunchOptions
import com.liorpolak.appkit.ShellConfig
import com.liorpolak.appkit.useCoreLibrary
import uniffi.evade_core.evadeDefaultFlags
import uniffi.evade_core.evadeFfAccounts
import uniffi.evade_core.evadeProductIds

class EvadeApplication : Application() {
    private var current: AppGraph? = null

    override fun onCreate() {
        useCoreLibrary("evade_core")
        super.onCreate()
    }

    fun graph(options: LaunchOptions): AppGraph = current ?: AppGraph(this, options).also { current = it }
}

class AppGraph(
    context: EvadeApplication,
    private val options: LaunchOptions,
) {
    val shell = AppShell(context, shellConfig(options.uiTest), options)
    val model = AppModel(Persistence.standard(context))
    val accountSync = EvadeAccountSync(model).also { model.bindAccountSync(it) }
    var accounts: Accounts? = null
        private set

    fun ensureAccounts(activity: Activity) {
        if (accounts != null) return
        if (options.uiTest) return
        val created =
            Accounts(
                AccountsConfig(
                    slug = "evade",
                    source = accountSync,
                    auth = FirebaseAccountAuth(activity, BuildConfig.GOOGLE_WEB_CLIENT_ID),
                    remote = FirebaseAccountRemote(accountSync.collections),
                    purchases = shell.purchases,
                    scope = shell.scope,
                ),
            )
        val raw = shell.flags.raw.toMutableMap()
        shell.flags.value("ff_accounts")?.let { raw.putIfAbsent("ff_accounts", it) }
        created.enabled = evadeFfAccounts(HashMap(raw))
        accountSync.attach(created)
        created.start()
        accounts = created
    }
}

private fun shellConfig(uiTest: Boolean) =
    ShellConfig(
        app =
            AppInfo(
                "Evade",
                "evade",
                BuildConfig.VERSION_NAME,
                BuildConfig.VERSION_CODE,
                BuildConfig.BUILD_COMMIT,
                BuildConfig.BUILD_DATE,
            ),
        revenueCatKey = BuildConfig.RC_API_KEY,
        productIds = evadeProductIds(),
        defaultFlags =
            evadeDefaultFlags().apply {
                if (uiTest) {
                    paywallAutoAfterTasks = 0u
                    paywallAutoSecondAfterTasks = 0u
                }
            },
        adUnits =
            if (BuildConfig.DEBUG) {
                AdUnits(
                    AdFormat.BANNER.testUnitId,
                    AdFormat.INTERSTITIAL.testUnitId,
                    AdFormat.REWARDED.testUnitId,
                    release = false,
                )
            } else {
                AdUnits(
                    BuildConfig.AD_BANNER,
                    BuildConfig.AD_INTERSTITIAL,
                    BuildConfig.AD_REWARDED,
                    release = true,
                )
            },
        appFlagDefaults = mapOf("ff_accounts" to "true"),
    )
