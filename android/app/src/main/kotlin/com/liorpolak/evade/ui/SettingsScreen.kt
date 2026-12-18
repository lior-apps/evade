package com.liorpolak.evade.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.VolumeUp
import androidx.compose.material.icons.outlined.Autorenew
import androidx.compose.material.icons.outlined.Contrast
import androidx.compose.material.icons.outlined.GraphicEq
import androidx.compose.material.icons.outlined.MusicNote
import androidx.compose.material.icons.outlined.PanTool
import androidx.compose.material.icons.outlined.Vibration
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.res.painterResource
import com.liorpolak.appkit.AboutSettings
import com.liorpolak.appkit.AccountSettings
import com.liorpolak.appkit.AppNavigator
import com.liorpolak.appkit.HelpButton
import com.liorpolak.appkit.PlanSettings
import com.liorpolak.appkit.PrivacyChoicesSetting
import com.liorpolak.appkit.PurchasesSettings
import com.liorpolak.appkit.ReplayTutorialSetting
import com.liorpolak.appkit.SectionTitle
import com.liorpolak.appkit.Setting
import com.liorpolak.appkit.SettingsGroup
import com.liorpolak.appkit.SupportSettings
import com.liorpolak.appkit.ToggleSetting
import com.liorpolak.appkit.testId
import com.liorpolak.evade.AppGraph
import com.liorpolak.evade.AppModel
import com.liorpolak.evade.R
import com.liorpolak.evade.UiIds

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

    val scrollBehavior = TopAppBarDefaults.pinnedScrollBehavior()
    Column(Modifier.fillMaxSize().nestedScroll(scrollBehavior.nestedScrollConnection)) {
        EvadeTopBar("Settings", navigator, scrollBehavior, Modifier.testId(UiIds.SETTINGS_BACK))
        Column(
            Modifier
                .weight(1f)
                .testId(UiIds.SETTINGS_SCROLL)
                .verticalScroll(rememberScrollState())
                .screenColumn()
                .padding(top = Space.underBar),
        ) {
            PlanSettings(shell.purchases, shell.app.name) { shell.monetization.paywall = "settings" }
            graph.accounts?.let { AccountSettings(it) }
            SettingsGroup("Preferences") {
                AppearanceSetting(model)
                HandednessSetting(model)
                SoundSettings(model)
                ReplayTutorialSetting(shell.tutorial)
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
            AboutSettings(shell.app, painterResource(R.drawable.icon_artwork), R.raw.aboutlibraries)
        }
    }
    if (confirmReset) ResetDialog(model) { confirmReset = false }
}

private fun soundtrackLabel(id: String): String =
    when (id) {
        "level-1" -> "Level 1"
        "level-2" -> "Level 2"
        "level-3" -> "Level 3"
        else -> id
    }

@Composable
private fun AppearanceSetting(model: AppModel) {
    var appearanceOpen by remember { mutableStateOf(false) }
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
}

@Composable
private fun HandednessSetting(model: AppModel) {
    var handOpen by remember { mutableStateOf(false) }
    Row(Modifier.fillMaxWidth()) {
        Setting(
            "Handedness",
            Icons.Outlined.PanTool,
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
}

@Composable
private fun SoundSettings(model: AppModel) {
    var trackOpen by remember { mutableStateOf(false) }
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
        Icons.Outlined.GraphicEq,
        model.sfxEnabled,
        Modifier.testId(UiIds.SETTINGS_SFX),
    ) { model.sfxEnabled = it }
    ToggleSetting(
        "Vibration",
        Icons.Outlined.Vibration,
        model.hapticsEnabled,
        Modifier.testId(UiIds.SETTINGS_HAPTICS),
    ) { model.hapticsEnabled = it }
}

@Composable
private fun ResetDialog(
    model: AppModel,
    dismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = { dismiss() },
        title = { Text("Reset scores and settings") },
        text = { Text("Scores and settings will reset. Diamonds and owned cosmetics will be kept.") },
        confirmButton = {
            TextButton(onClick = {
                model.resetProgress()
                dismiss()
            }) { Text("Reset scores and settings") }
        },
        dismissButton = { TextButton(onClick = { dismiss() }) { Text("Cancel") } },
    )
}
