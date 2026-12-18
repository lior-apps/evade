package com.liorpolak.evade

import android.content.Intent
import android.os.Bundle
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.appcompat.app.AppCompatActivity
import androidx.core.graphics.drawable.toDrawable
import com.liorpolak.appkit.launchOptions
import com.liorpolak.evade.ui.EvadeTheme
import com.liorpolak.evade.ui.RootScreen

class MainActivity : AppCompatActivity() {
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
        val app = application as? EvadeApplication ?: return
        val graph = app.graph(intent.launchOptions(BuildConfig.DEBUG))
        graph.startAccounts(this)
        if (graph.options.uiTest && intent.getStringExtra("scores_fixture") == "seeded") graph.model.seedScoresFixture()
        setContent {
            EvadeTheme(graph.model.appearance) {
                RootScreen(graph, openPlay, openSettings)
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
