package com.liorpolak.evade

import android.app.Application
import com.liorpolak.appkit.AdFormat
import com.liorpolak.appkit.AdUnits
import com.liorpolak.appkit.AppInfo
import com.liorpolak.appkit.AppShell
import com.liorpolak.appkit.LaunchOptions
import com.liorpolak.appkit.ShellConfig
import com.liorpolak.appkit.useCoreLibrary
import uniffi.evade_core.evadeDefaultFlags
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
    options: LaunchOptions,
) {
    val shell = AppShell(context, shellConfig(options.uiTest), options)
    val model = AppModel(Persistence.standard(context))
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
