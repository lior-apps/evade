package com.liorpolak.evade.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Accent = Color(0xFF5CE1A8)
val OnAccent = Color(0xFF0B0A0C)
val Ink = Color(0xFFF4F1F2)
val InkSecondary = Color(0xFFB8B0B4)
val Surface = Color(0xFF1A1718)
val Background = Color(0xFF0B0A0C)

private val DarkColors =
    darkColorScheme(
        primary = Accent,
        onPrimary = OnAccent,
        background = Background,
        surface = Surface,
        onBackground = Ink,
        onSurface = Ink,
        onSurfaceVariant = InkSecondary,
    )

private val LightColors =
    lightColorScheme(
        primary = Accent,
        onPrimary = OnAccent,
        background = Color(0xFFF4F1F2),
        surface = Color(0xFFFFFFFF),
        onBackground = Color(0xFF1A1718),
        onSurface = Color(0xFF1A1718),
        onSurfaceVariant = Color(0xFF5C5558),
    )

@Composable
fun EvadeTheme(
    appearance: String,
    content: @Composable () -> Unit,
) {
    val dark =
        when (appearance.lowercase()) {
            "light" -> false
            "system" -> isSystemInDarkTheme()
            else -> true
        }
    MaterialTheme(colorScheme = if (dark) DarkColors else LightColors, content = content)
}
