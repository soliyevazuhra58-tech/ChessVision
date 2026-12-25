package com.chessvision.ai.feature.detection

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.chessvision.ai.core.model.PlayerColor

@Composable
fun ColorSelectionDialog(
    onSelect: (PlayerColor) -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Which side are you playing?") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Choose your color to orient the chessboard and move arrows.")
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Button(
                        onClick = { onSelect(PlayerColor.WHITE) },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("White ♔")
                    }
                    OutlinedButton(
                        onClick = { onSelect(PlayerColor.BLACK) },
                        modifier = Modifier.weight(1f)
                    ) {
                        Text("Black ♚")
                    }
                }
            }
        },
        confirmButton = {}
    )
}
