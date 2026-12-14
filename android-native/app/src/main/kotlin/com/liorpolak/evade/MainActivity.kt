package com.liorpolak.evade

import android.content.Intent
import android.os.Bundle
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.graphics.drawable.toDrawable
import com.liorpolak.appkit.parseLaunchOptions
import com.liorpolak.evade.ui.EvadeTheme
import com.liorpolak.evade.ui.RootScreen

class MainActivity : AppCompatActivity() {
    private var graph: AppGraph? = null
    private var openPlay = false
    private var openSettings = false

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
        )
        super.onCreate(savedInstanceState)
        window.setBackgroundDrawable(0xFF0B0A0C.toInt().toDrawable())
        applyDeepLink(intent)
        val extras = intent.extras
        val strings =
            extras
                ?.keySet()
                ?.mapNotNull { key -> extras.getString(key)?.let { key to it } }
                ?.toMap()
                .orEmpty()
        val app = application as? EvadeApplication ?: return
        val graph = app.graph(parseLaunchOptions(strings, BuildConfig.DEBUG)).also { graph = it }
        graph.ensureAccounts(this)
        setContent {
            EvadeTheme(graph.model.appearance) {
                RootScreen(graph, this, openPlay, openSettings)
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        applyDeepLink(intent)
    }

    private fun applyDeepLink(intent: Intent) {
        val data = intent.dataString.orEmpty()
        openPlay = data.contains("://play")
        openSettings = data.contains("://settings")
        intent.data = null
    }
}
