package com.chessvision.ai.feature.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val DarkColors = darkColorScheme(
    primary = Color(0xFF10B981),
    secondary = Color(0xFF3B82F6),
    background = Color(0xFF0D1015),
    surface = Color(0xFF151A22),
    error = Color(0xFFEF4444),
    onBackground = Color(0xFFF1F5F9),
    onSurface = Color(0xFFF1F5F9)
)

private val LightColors = lightColorScheme(
    primary = Color(0xFF059669),
    secondary = Color(0xFF2563EB),
    background = Color(0xFFF7F8FA),
    surface = Color(0xFFFFFFFF),
    error = Color(0xFFDC2626),
    onBackground = Color(0xFF111827),
    onSurface = Color(0xFF111827)
)

@Composable
fun ChessVisionTheme(
    darkTheme: Boolean,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}
