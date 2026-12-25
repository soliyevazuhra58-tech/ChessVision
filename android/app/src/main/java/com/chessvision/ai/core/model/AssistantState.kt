package com.chessvision.ai.core.model

enum class AssistantState {
    IDLE,
    SCANNING,
    BOARD_FOUND,
    BOARD_NOT_FOUND,
    COLOR_SELECTION,
    READY,
    ANALYZING,
    STOPPED,
    ERROR
}

enum class PlayerColor(val fenChar: Char) {
    WHITE('w'),
    BLACK('b')
}

enum class AppLanguage(val code: String) {
    ENGLISH("en"),
    UZBEK("uz"),
    RUSSIAN("ru")
}

data class BoardBounds(
    val left: Int,
    val top: Int,
    val right: Int,
    val bottom: Int
)

data class DetectionResult(
    val detected: Boolean,
    val confidencePercent: Int,
    val bounds: BoardBounds?,
    val edgeAlignmentScore: Int,
    val checkerboardScore: Int,
    val message: String,
    val pieceModelAvailable: Boolean = false
)

data class EngineLine(
    val multiPvRank: Int,
    val bestMoveUci: String,
    val scoreCp: Int?,
    val mateIn: Int?,
    val depth: Int,
    val principalVariation: List<String>
)

data class AnalysisSnapshot(
    val fen: String,
    val depth: Int,
    val lines: List<EngineLine>,
    val nodes: Long = 0L
)

data class AppSettings(
    val bubbleSizeDp: Int = 56,
    val bubbleOpacity: Float = 0.94f,
    val darkTheme: Boolean = true,
    val language: AppLanguage = AppLanguage.ENGLISH,
    val confidenceThreshold: Int = 62,
    val stockfishDepth: Int = 14,
    val multiPv: Int = 3,
    val soundFeedback: Boolean = true,
    val vibrationFeedback: Boolean = true,
    val localOnlyPrivacy: Boolean = true,
    val playerColor: PlayerColor = PlayerColor.WHITE
)
