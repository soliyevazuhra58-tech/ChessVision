package com.chessvision.ai.feature.home

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.chessvision.ai.feature.analysis.AnalysisBoardComposable
import com.chessvision.ai.feature.detection.ColorSelectionDialog

@Composable
fun HomeScreen(
    viewModel: HomeViewModel,
    onStartOverlay: () -> Unit,
    onStopOverlay: () -> Unit
) {
    val state by viewModel.assistantState.collectAsState()
    val fen by viewModel.currentFen.collectAsState()
    val analysis by viewModel.analysis.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val statusMsg by viewModel.statusMessage.collectAsState()
    var showColorDialog by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(
            text = "ChessVision AI",
            style = MaterialTheme.typography.headlineSmall
        )
        Text(
            text = "State: ${state.name} · Side: ${settings.playerColor.name}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.7f)
        )

        AnalysisBoardComposable(
            fen = fen,
            orientation = settings.playerColor,
            bestMoveUci = analysis?.lines?.firstOrNull()?.bestMoveUci
        )

        Text(
            text = statusMsg,
            style = MaterialTheme.typography.bodySmall
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Button(
                onClick = onStartOverlay,
                modifier = Modifier.weight(1f)
            ) {
                Text("Start Overlay")
            }
            OutlinedButton(
                onClick = {
                    viewModel.stopAll()
                    onStopOverlay()
                },
                modifier = Modifier.weight(1f)
            ) {
                Text("STOP")
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedButton(
                onClick = { showColorDialog = true },
                modifier = Modifier.weight(1f)
            ) {
                Text("Choose Side")
            }
            Button(
                onClick = { viewModel.analyzeCurrentPosition() },
                modifier = Modifier.weight(1f)
            ) {
                Text("Analyze")
            }
        }

        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = "Practice & offline analysis only. Does not overlay live rated third-party games.",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.55f)
        )
    }

    if (showColorDialog) {
        ColorSelectionDialog(
            onSelect = { color ->
                viewModel.confirmPlayerColor(color)
                showColorDialog = false
            },
            onDismiss = { showColorDialog = false }
        )
    }
}
