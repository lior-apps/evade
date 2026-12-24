package com.liorpolak.evade

import android.app.Application
import androidx.lifecycle.lifecycleScope
import com.liorpolak.appkit.Accounts
import com.liorpolak.appkit.AdFormat
import com.liorpolak.appkit.AdUnits
import com.liorpolak.appkit.AppInfo
import com.liorpolak.appkit.AppShell
import com.liorpolak.appkit.LaunchOptions
import com.liorpolak.appkit.ShellConfig
import com.liorpolak.appkit.accounts
import com.liorpolak.appkit.attachAccounts
import com.liorpolak.appkit.useCoreLibrary
import uniffi.evade_core.evadeDefaultFlags
import uniffi.evade_core.evadeProductIds

class EvadeApplication : Application() {
    private var current: AppGraph? = null

    override fun onCreate() {
        useCoreLibrary("evade_core")
        super.onCreate()
    }

    fun graph(options: LaunchOptions): AppGraph {
        val existing = current
        if (existing != null && existing.options == options) return existing
        return AppGraph(this, options).also { current = it }
    }
}

class AppGraph(
    context: EvadeApplication,
    val options: LaunchOptions,
) {
    val model = AppModel(Persistence(context))
    val shell = AppShell(context, shellConfig(options.uiTest), options)
    val accountSync = EvadeAccountSync(model).also { model.bindAccountSync(it) }
    var accounts: Accounts? = null
        private set

    fun startAccounts(activity: MainActivity) {
        if (BuildConfig.DEBUG && options.uiTest && activity.intent.getStringExtra("account_fixture") == "signed-in") {
            val fixture =
                shell.accounts(activity, accountSync, activity.lifecycleScope, BuildConfig.GOOGLE_WEB_CLIENT_ID, OfflineAccountAuth())
            accounts = fixture
            accountSync.attach(fixture)
            fixture.start()
            return
        }
        shell.attachAccounts(activity, accountSync, BuildConfig.GOOGLE_WEB_CLIENT_ID) {
            accounts = it
            accountSync.attach(it)
        }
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
    )
