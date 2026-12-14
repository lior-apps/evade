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

// Bundle extras helpers below.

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
        // Maestro may pass booleans/ints; kit LaunchOptions expects "1"/"0" strings.
        val strings = intent.extras.toLaunchExtraStrings()
        accountFixtureSignedIn = strings["account_fixture"] == "signed-in"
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

/** Process-wide fixture flag for OfflineAccountAuth (Maestro launch args). */
var accountFixtureSignedIn: Boolean = false

@Suppress("DEPRECATION")
private fun Bundle?.toLaunchExtraStrings(): Map<String, String> {
    if (this == null) return emptyMap()
    return keySet().mapNotNull { key ->
        when (val raw = get(key)) {
            null -> null
            is String -> key to raw
            is Boolean -> key to if (raw) "1" else "0"
            is Number -> key to raw.toString()
            else -> key to raw.toString()
        }
    }.toMap()
}
