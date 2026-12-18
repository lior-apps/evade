package com.liorpolak.evade.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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

/** Accent as text or a selection stroke on the ground or a surface: the yellow on dark, a dark gold that keeps 4.5:1 on bone. */
val AccentText: Color
    @Composable get() = if (MaterialTheme.colorScheme.background == Background) Accent else Color(0xFF6B5300)

/** Barlow Condensed Bold, the display face (OFL, design/fonts). */
val Display = FontFamily(Font(R.font.barlow_condensed_bold))

private val DarkColors =
    darkColorScheme(
        primary = Accent,
        onPrimary = OnAccent,
        background = Background,
        surface = Surface,
        surfaceContainer = Surface,
        onBackground = Ink,
        onSurface = Ink,
        onSurfaceVariant = InkSecondary,
        error = Danger,
    )

private val LightColors =
    lightColorScheme(
        primary = Color(0xFF6B5300),
        onPrimary = Color(0xFFEDEDE6),
        background = Color(0xFFEDEDE6),
        surface = Color(0xFFE0E0D7),
        surfaceContainer = Color(0xFFE0E0D7),
        onBackground = Color(0xFF0A0A0B),
        onSurface = Color(0xFF0A0A0B),
        onSurfaceVariant = Color(0xFF494943),
        error = Color(0xFFB3261E),
    )

// The one type scale (DESIGN.md "Type"). Display roles are Barlow; every sentence stays Roboto. All sizes in sp.

/** Score hero, game-over score, continue countdown. */
val Hero = TextStyle(fontFamily = Display, fontSize = 96.sp, lineHeight = 96.sp)

/** Menu wordmark, onboarding step headline, empty-state headline. */
val Headline = TextStyle(fontFamily = Display, fontSize = 60.sp, lineHeight = 56.sp)

/** Sheet and dialog titles; row, pack, balance and HUD numbers. */
val Title = TextStyle(fontFamily = Display, fontSize = 26.sp, lineHeight = 30.sp)

/** The top app bar title: the display face at Material's titleLarge size (the iOS bar uses 17 pt scaled with .headline). */
val BarTitle = TextStyle(fontFamily = Display, fontSize = 22.sp, lineHeight = 28.sp)

/** The tracked uppercase Barlow label: group labels, chips, tile states, button labels. Callers upper-case the text. */
val Label = TextStyle(fontFamily = Display, fontSize = 17.sp, lineHeight = 20.sp, letterSpacing = 1.2.sp)

/** Menu links and Skip: Roboto semibold, the same role as iOS `Theme.link` (.subheadline semibold). */
val Link = TextStyle(fontSize = 15.sp, lineHeight = 20.sp, fontWeight = FontWeight.SemiBold)

/** Spacing and shape (DESIGN.md "Space and shape"). Every corner is square. */
object Space {
    val margin = 24.dp

    /** First content under the top app bar. */
    val underBar = 8.dp
    val content = 600.dp
    val section = 28.dp
    val item = 16.dp
    val small = 10.dp
    val gutter = 6.dp

    /** Text stacked under text inside one row or tile (name over state, number over caption). */
    val tight = 4.dp
}

/** The screen column: readable width, centred, with the screen margin. Apply after scrolling. */
fun Modifier.screenColumn(): Modifier =
    fillMaxWidth()
        .wrapContentWidth(Alignment.CenterHorizontally)
        .widthIn(max = Space.content + Space.margin * 2)
        .padding(horizontal = Space.margin)

/** Grouped digits in the device locale ("1,500"), as SwiftUI prints an interpolated integer on iOS. */
fun Long.grouped(): String = "%,d".format(this)

/** Art aspect ratios (DESIGN.md "Art"): banner 5:2, onboarding stage 4:3, shop tile 3:2. */
object Art {
    const val BANNER = 2.5f
    const val STAGE = 4f / 3f
    const val TILE = 1.5f
}

private val DisplayTypography =
    Typography().run {
        copy(
            displayLarge = Hero,
            displayMedium = Headline,
            headlineSmall = Title,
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
