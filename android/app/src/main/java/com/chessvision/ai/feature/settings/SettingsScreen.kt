package com.chessvision.ai.feature.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.chessvision.ai.core.model.AppSettings

@Composable
fun SettingsScreen(
    settings: AppSettings,
    onUpdate: ((AppSettings) -> AppSettings) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Settings", style = MaterialTheme.typography.headlineSmall)

        Text("Bubble Size: ${settings.bubbleSizeDp} dp")
        Slider(
            value = settings.bubbleSizeDp.toFloat(),
            onValueChange = { v -> onUpdate { it.copy(bubbleSizeDp = v.toInt()) } },
            valueRange = 44f..72f
        )

        Text("Stockfish Depth: ${settings.stockfishDepth}")
        Slider(
            value = settings.stockfishDepth.toFloat(),
            onValueChange = { v -> onUpdate { it.copy(stockfishDepth = v.toInt()) } },
            valueRange = 6f..22f
        )

        Text("Confidence Threshold: ${settings.confidenceThreshold}%")
        Slider(
            value = settings.confidenceThreshold.toFloat(),
            onValueChange = { v -> onUpdate { it.copy(confidenceThreshold = v.toInt()) } },
            valueRange = 40f..95f
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Dark Mode")
            Switch(
                checked = settings.darkTheme,
                onCheckedChange = { checked -> onUpdate { it.copy(darkTheme = checked) } }
            )
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Local-Only Privacy")
            Switch(
                checked = settings.localOnlyPrivacy,
                onCheckedChange = { checked -> onUpdate { it.copy(localOnlyPrivacy = checked) } }
            )
        }
    }
}
