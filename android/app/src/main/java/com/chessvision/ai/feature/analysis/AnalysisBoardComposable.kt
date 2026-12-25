package com.chessvision.ai.feature.analysis

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import com.chessvision.ai.core.model.PlayerColor

@Composable
fun AnalysisBoardComposable(
    fen: String,
    orientation: PlayerColor,
    bestMoveUci: String? = null,
    modifier: Modifier = Modifier
) {
    val lightSquare = Color(0xFFDDE3EC)
    val darkSquare = Color(0xFF49586B)
    val arrowGreen = Color(0xFF10B981)

    Canvas(
        modifier = modifier
            .fillMaxWidth()
            .aspectRatio(1f)
    ) {
        val cell = size.width / 8f
        for (r in 0 until 8) {
            for (c in 0 until 8) {
                val isLight = (r + c) % 2 == 0
                drawRect(
                    color = if (isLight) lightSquare else darkSquare,
                    topLeft = Offset(c * cell, r * cell),
                    size = Size(cell, cell)
                )
            }
        }

        // Draw directional best-move arrow in practice view
        if (bestMoveUci != null && bestMoveUci.length >= 4) {
            val fromCenter = uciSquareCenter(bestMoveUci.substring(0, 2), orientation, cell)
            val toCenter = uciSquareCenter(bestMoveUci.substring(2, 4), orientation, cell)
            if (fromCenter != null && toCenter != null) {
                drawLine(
                    color = arrowGreen.copy(alpha = 0.88f),
                    start = fromCenter,
                    end = toCenter,
                    strokeWidth = cell * 0.14f,
                    cap = StrokeCap.Round
                )
            }
        }
    }
}

private fun uciSquareCenter(square: String, orientation: PlayerColor, cell: Float): Offset? {
    if (square.length != 2) return null
    val file = square[0] - 'a'
    val rank = square[1] - '1'
    if (file !in 0..7 || rank !in 0..7) return null
    val col = if (orientation == PlayerColor.WHITE) file else 7 - file
    val row = if (orientation == PlayerColor.WHITE) 7 - rank else rank
    return Offset(col * cell + cell / 2f, row * cell + cell / 2f)
}
