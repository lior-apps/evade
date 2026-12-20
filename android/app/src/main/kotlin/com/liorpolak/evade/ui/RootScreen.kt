package com.liorpolak.evade.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.SportsEsports
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.TopAppBarScrollBehavior
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.testTagsAsResourceId
import androidx.compose.ui.text.style.TextOverflow
import androidx.navigation3.runtime.NavEntry
import androidx.navigation3.runtime.NavKey
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.AppScaffold
import com.liorpolak.appkit.AppTab
import com.liorpolak.appkit.PaywallContent
import com.liorpolak.appkit.rememberAppNavigator
import com.liorpolak.evade.AppGraph
import kotlinx.serialization.Serializable

@Serializable
data object MenuKey : NavKey

@Serializable
data object ShopKey : NavKey

@Serializable
data object SettingsKey : NavKey

@Serializable
data object ScoresKey : NavKey

@Serializable
data object InstructionsKey : NavKey

@Serializable
data object PlayKey : NavKey

// Do not reuse menu.play here — that id is the Play button; Maestro would tap the tab instead.
private val menuTab = AppTab(MenuKey, "Menu", Icons.Outlined.SportsEsports, "tab.menu")

private val paywall =
    PaywallContent(
        benefits =
            listOf(
                "Uninterrupted arcade runs",
                "No interstitial breaks after a run",
                "Keep the hazard field clear of ads",
            ),
    )

@Composable
fun RootScreen(
    graph: AppGraph,
    openPlay: Boolean = false,
    openSettings: Boolean = false,
) {
    val navigator = rememberAppNavigator(listOf(menuTab))
    LaunchedEffect(openPlay, openSettings) {
        // Deep links should land on the target screen, not under the first-run tutorial.
        if (openPlay || openSettings) graph.shell.tutorial.skip()
        when {
            openPlay -> navigator.open(PlayKey)
            openSettings -> navigator.open(SettingsKey)
        }
    }
    // Single-tab scaffold (Evade is stack-based like iOS NavigationStack).
    Box(Modifier.fillMaxSize()) {
        AppScaffold(
            graph.shell,
            navigator,
            paywall,
            bannerOn = { false },
            modifier = Modifier.semantics { testTagsAsResourceId = true },
        ) { key ->
            NavEntry(key) {
                when (key) {
                    MenuKey -> MainMenuScreen(graph, navigator)
                    ShopKey -> ShopScreen(graph, navigator)
                    SettingsKey -> SettingsScreen(graph, navigator)
                    ScoresKey -> HighScoresScreen(graph, navigator)
                    InstructionsKey -> InstructionsScreen(graph, navigator)
                    PlayKey -> PlayScreen(graph, navigator)
                    else -> MainMenuScreen(graph, navigator)
                }
            }
        }
        // Onboarding is the full-screen first run (and Settings > Show onboarding); the kit's TutorialState marks it seen.
        val tutorial = graph.shell.tutorial
        if (tutorial.showing) {
            OnboardingScreen(tutorial, graph.model.data.commerce.equipped) { navigator.open(PlayKey) }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun EvadeTopBar(
    title: String,
    navigator: AppNavigator,
    scrollBehavior: TopAppBarScrollBehavior,
    modifier: Modifier = Modifier,
    actions: @Composable RowScope.() -> Unit = {},
) {
    // The one screen title: small, start-aligned, pinned, in the display face; the ground until content scrolls under it.
    TopAppBar(
        title = {
            Text(
                title,
                Modifier.semantics { heading() },
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                style = BarTitle,
                color = MaterialTheme.colorScheme.onBackground,
            )
        },
        colors =
            TopAppBarDefaults.topAppBarColors(
                containerColor = MaterialTheme.colorScheme.background,
                scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer,
            ),
        navigationIcon = {
            IconButton(onClick = navigator::back, modifier = modifier) {
                Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Back")
            }
        },
        actions = actions,
        scrollBehavior = scrollBehavior,
    )
}
