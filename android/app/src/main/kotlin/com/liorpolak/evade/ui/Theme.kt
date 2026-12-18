package com.liorpolak.evade.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import com.liorpolak.evade.R

// Hazard-field palette (design/tokens.json, DESIGN.md "Appearance"), the same values as iOS Theme.swift.
val Accent = Color(0xFFFFD400)
val OnAccent = Color(0xFF0A0A0B)
val Ink = Color(0xFFEDEDE6)
val InkSecondary = Color(0xFFA8A8A1)
val Surface = Color(0xFF151516)
val Background = Color(0xFF0A0A0B)

/** The fatal-hazard red on dark, and on the field, which stays dark in both appearances. */
val Danger = Color(0xFFFF6B6B)

/** Booster green as text: the field's #64EC7A on dark, a deep green that keeps 4.5:1 on bone. */
val Boost: Color
    @Composable get() = if (MaterialTheme.colorScheme.background == Background) Color(0xFF64EC7A) else Color(0xFF1E6B32)

/** Barlow Condensed Bold, the display face (OFL, design/fonts). */
val Display = FontFamily(Font(R.font.barlow_condensed_bold))

private val DarkColors =
    darkColorScheme(
        primary = Accent,
        onPrimary = OnAccent,
        background = Background,
        surface = Surface,
        onBackground = Ink,
        onSurface = Ink,
        onSurfaceVariant = InkSecondary,
        error = Danger,
    )

private val LightColors =
    lightColorScheme(
        primary = Accent,
        onPrimary = OnAccent,
        background = Color(0xFFEDEDE6),
        surface = Color(0xFFE0E0D7),
        onBackground = Color(0xFF0A0A0B),
        onSurface = Color(0xFF0A0A0B),
        onSurfaceVariant = Color(0xFF494943),
        error = Color(0xFFB3261E),
    )

private val DisplayTypography =
    Typography().run {
        copy(
            displayLarge = displayLarge.copy(fontFamily = Display),
            displayMedium = displayMedium.copy(fontFamily = Display),
            headlineLarge = headlineLarge.copy(fontFamily = Display),
            headlineMedium = headlineMedium.copy(fontFamily = Display),
        )
    }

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
    MaterialTheme(colorScheme = if (dark) DarkColors else LightColors, typography = DisplayTypography, content = content)
}
