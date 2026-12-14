package com.liorpolak.evade.ui

import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.VolumeUp
import androidx.compose.material.icons.outlined.Autorenew
import androidx.compose.material.icons.outlined.Code
import androidx.compose.material.icons.outlined.Contrast
import androidx.compose.material.icons.outlined.Copyright
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Handshake
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.MusicNote
import androidx.compose.material.icons.outlined.Replay
import androidx.compose.material.icons.outlined.Vibration
import androidx.compose.material.icons.outlined.WorkspacePremium
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.liorpolak.appkit.AccountSettings
import com.liorpolak.appkit.AppInfo
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.HelpButton
import com.liorpolak.appkit.PrivacyChoicesSetting
import com.liorpolak.appkit.PurchasesSettings
import com.liorpolak.appkit.SectionTitle
import com.liorpolak.appkit.Setting
import com.liorpolak.appkit.SettingsGroup
import com.liorpolak.appkit.SupportSettings
import com.liorpolak.appkit.TestTags
import com.liorpolak.appkit.ToggleSetting
import com.liorpolak.appkit.openLink
import com.liorpolak.appkit.testId
import com.liorpolak.evade.AppGraph
import com.liorpolak.evade.UiIds
import java.time.Year

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    graph: AppGraph,
    navigator: AppNavigator,
) {
    LaunchedScreen("Settings")
    val model = graph.model
    val shell = graph.shell
    var confirmReset by remember { mutableStateOf(false) }
    var appearanceOpen by remember { mutableStateOf(false) }
    var handOpen by remember { mutableStateOf(false) }
    var trackOpen by remember { mutableStateOf(false) }
    var licensesOpen by remember { mutableStateOf(false) }

    Column(Modifier.fillMaxSize()) {
        TopAppBar(
            title = { Text("Settings") },
            navigationIcon = {
                IconButton(
                    onClick = navigator::back,
                    modifier = Modifier.testId(UiIds.SETTINGS_BACK),
                ) {
                    Icon(Icons.AutoMirrored.Outlined.ArrowBack, contentDescription = "Back")
                }
            },
        )
        Column(
            Modifier
                .weight(1f)
                .testId(UiIds.SETTINGS_SCROLL)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp),
        ) {
            // Expo Maestro uses settings.paywall; kit PlanSettings uses settings.unlock.
            SettingsGroup("Plan") {
                val adsRemoved = shell.purchases.adsRemoved
                Setting(
                    if (adsRemoved) "Ads removed" else "Free",
                    Icons.Outlined.WorkspacePremium,
                    value = if (adsRemoved) "Ads removed." else null,
                    end =
                        if (!adsRemoved) {
                            {
                                Button(
                                    onClick = { shell.monetization.paywall = "settings" },
                                    modifier = Modifier.testId(UiIds.SETTINGS_PAYWALL),
                                ) { Text("Remove ads") }
                            }
                        } else {
                            null
                        },
                )
            }
            graph.accounts?.let { AccountSettings(it) }
            SettingsGroup("Preferences") {
                Setting(
                    "Appearance",
                    Icons.Outlined.Contrast,
                    Modifier
                        .testId(UiIds.SETTINGS_APPEARANCE)
                        .clickable { appearanceOpen = true },
                    value = model.appearance.replaceFirstChar { it.uppercase() },
                )
                DropdownMenu(expanded = appearanceOpen, onDismissRequest = { appearanceOpen = false }) {
                    listOf("system", "light", "dark").forEach { wire ->
                        DropdownMenuItem(
                            text = { Text(wire.replaceFirstChar { it.uppercase() }) },
                            onClick = {
                                model.updateAppearance(wire)
                                appearanceOpen = false
                            },
                        )
                    }
                }
                Row(Modifier.fillMaxWidth()) {
                    Setting(
                        "Handedness",
                        Icons.Outlined.Handshake,
                        Modifier
                            .weight(1f)
                            .testId(UiIds.SETTINGS_HANDEDNESS)
                            .clickable { handOpen = true },
                        value = model.handedness.replaceFirstChar { it.uppercase() },
                    )
                    HelpButton(
                        "Handedness",
                        "Right-handed puts primary controls on the right; left-handed mirrors them.",
                        Modifier.testId(UiIds.SETTINGS_HELP_HANDEDNESS),
                        description = "Help",
                    )
                }
                DropdownMenu(expanded = handOpen, onDismissRequest = { handOpen = false }) {
                    listOf("right", "left").forEach { wire ->
                        DropdownMenuItem(
                            text = { Text(wire.replaceFirstChar { it.uppercase() }) },
                            onClick = {
                                model.handedness = wire
                                handOpen = false
                            },
                        )
                    }
                }
                ToggleSetting(
                    "Background music",
                    Icons.AutoMirrored.Outlined.VolumeUp,
                    model.musicEnabled,
                    Modifier.testId(UiIds.SETTINGS_MUSIC),
                ) { model.musicEnabled = it }
                Setting(
                    "Soundtrack",
                    Icons.Outlined.MusicNote,
                    Modifier
                        .testId(UiIds.SETTINGS_SOUNDTRACK)
                        .clickable { trackOpen = true },
                    value = soundtrackLabel(model.soundtrack),
                )
                DropdownMenu(expanded = trackOpen, onDismissRequest = { trackOpen = false }) {
                    listOf("level-1", "level-2", "level-3").forEach { id ->
                        DropdownMenuItem(
                            text = { Text(soundtrackLabel(id)) },
                            onClick = {
                                model.soundtrack = id
                                trackOpen = false
                            },
                        )
                    }
                }
                ToggleSetting(
                    "Sound effects",
                    Icons.AutoMirrored.Outlined.VolumeUp,
                    model.sfxEnabled,
                    Modifier.testId(UiIds.SETTINGS_SFX),
                ) { model.sfxEnabled = it }
                ToggleSetting(
                    "Vibration",
                    Icons.Outlined.Vibration,
                    model.hapticsEnabled,
                    Modifier.testId(UiIds.SETTINGS_HAPTICS),
                ) { model.hapticsEnabled = it }
                Setting(
                    "Replay tutorial",
                    Icons.Outlined.Replay,
                    Modifier.testId(UiIds.SETTINGS_TUTORIAL),
                    action = { shell.tutorial.replay() },
                )
            }
            SettingsGroup("Privacy") {
                PrivacyChoicesSetting(shell.ads)
            }
            SupportSettings(shell.feedback)
            PurchasesSettings(shell.purchases)
            SectionTitle("Reset")
            Setting(
                "Reset scores and settings",
                Icons.Outlined.Autorenew,
                Modifier
                    .testId(UiIds.SETTINGS_RESET)
                    .clickable { confirmReset = true },
            )
            AboutSection(shell.app) { licensesOpen = true }
        }
    }
    if (confirmReset) {
        AlertDialog(
            onDismissRequest = { confirmReset = false },
            title = { Text("Reset scores and settings") },
            text = { Text("Scores and settings will reset. Diamonds and owned cosmetics will be kept.") },
            confirmButton = {
                TextButton(onClick = {
                    model.resetProgress()
                    confirmReset = false
                }) { Text("Reset scores and settings") }
            },
            dismissButton = { TextButton(onClick = { confirmReset = false }) { Text("Cancel") } },
        )
    }
    if (licensesOpen) {
        AlertDialog(
            onDismissRequest = { licensesOpen = false },
            title = { Text("Open-source licenses") },
            text = { Text("Third-party notices ship with the release build.") },
            confirmButton = {
                TextButton(
                    onClick = { licensesOpen = false },
                    modifier = Modifier.testId(TestTags.HELP_DONE),
                ) { Text("Done") }
            },
        )
    }
}

@Composable
private fun AboutSection(
    app: AppInfo,
    openLicenses: () -> Unit,
) {
    val activity = LocalActivity.current ?: return
    SettingsGroup("About") {
        // Marker for Maestro scrollUntilVisible(settings.about).
        Setting(app.buildLine, Icons.Outlined.Code, Modifier.testId(UiIds.SETTINGS_ABOUT))
        Setting("© ${Year.now().value} Lior Polak", Icons.Outlined.Copyright, Modifier.testId(TestTags.SETTINGS_COPYRIGHT))
        Setting(app.supportEmail, Icons.Outlined.Email, Modifier.testId(TestTags.SETTINGS_SUPPORT_EMAIL), link = true) {
            openLink(activity, "mailto:${app.supportEmail}?subject=${app.name}%20support")
        }
        Setting("Terms of use", Icons.Outlined.Description, Modifier.testId(TestTags.SETTINGS_TERMS), link = true) {
            openLink(activity, AppInfo.TERMS_URL)
        }
        Setting("Privacy policy", Icons.Outlined.Lock, Modifier.testId(TestTags.SETTINGS_PRIVACY), link = true) {
            openLink(activity, app.privacyUrl)
        }
        Setting(
            "Open-source licenses",
            Icons.Outlined.Code,
            Modifier.testId(UiIds.SETTINGS_ABOUT_LICENSES),
        ) { openLicenses() }
    }
}

private fun soundtrackLabel(id: String): String =
    when (id) {
        "level-1" -> "Level 1"
        "level-2" -> "Level 2"
        "level-3" -> "Level 3"
        else -> id
    }
