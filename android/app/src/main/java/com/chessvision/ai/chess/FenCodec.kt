package com.chessvision.ai.chess

/**
 * Pure-Kotlin FEN parser, validator, and 8x8 matrix converter.
 * Fully unit-testable without Android dependencies.
 */
object FenCodec {
    private val VALID_PIECES = setOf('P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k')

    data class ParsedPosition(
        val board: Array<CharArray>,
        val sideToMove: Char,
        val castling: String,
        val enPassant: String,
        val halfMoveClock: Int,
        val fullMoveNumber: Int
    )

    fun parse(fen: String): Result<ParsedPosition> {
        val parts = fen.trim().split(Regex("\\s+"))
        if (parts.size < 4) {
            return Result.failure(IllegalArgumentException("FEN must contain at least 4 fields"))
        }

        val ranks = parts[0].split("/")
        if (ranks.size != 8) {
            return Result.failure(IllegalArgumentException("FEN board must have exactly 8 ranks"))
        }

        val board = Array(8) { CharArray(8) { '.' } }
        var whiteKings = 0
        var blackKings = 0

        for (r in 0 until 8) {
            var fileIdx = 0
            for (ch in ranks[r]) {
                when {
                    ch in '1'..'8' -> fileIdx += ch.digitToInt()
                    ch in VALID_PIECES -> {
                        if (fileIdx >= 8) {
                            return Result.failure(IllegalArgumentException("Rank ${8 - r} overflows 8 files"))
                        }
                        board[r][fileIdx] = ch
                        if (ch == 'K') whiteKings++
                        if (ch == 'k') blackKings++
                        fileIdx++
                    }
                    else -> return Result.failure(IllegalArgumentException("Invalid FEN piece character: $ch"))
                }
            }
            if (fileIdx != 8) {
                return Result.failure(IllegalArgumentException("Rank ${8 - r} has $fileIdx files instead of 8"))
            }
        }

        if (whiteKings != 1 || blackKings != 1) {
            return Result.failure(IllegalArgumentException("Position must contain exactly one White and one Black king"))
        }

        val side = parts[1].singleOrNull()
        if (side != 'w' && side != 'b') {
            return Result.failure(IllegalArgumentException("Invalid side to move: ${parts[1]}"))
        }

        val halfMove = parts.getOrNull(4)?.toIntOrNull() ?: 0
        val fullMove = parts.getOrNull(5)?.toIntOrNull() ?: 1

        return Result.success(ParsedPosition(board, side, parts[2], parts[3], halfMove, fullMove))
    }

    fun encode(position: ParsedPosition): String {
        val rankStrings = position.board.map { row ->
            val sb = StringBuilder()
            var empty = 0
            for (ch in row) {
                if (ch == '.') {
                    empty++
                } else {
                    if (empty > 0) {
                        sb.append(empty)
                        empty = 0
                    }
                    sb.append(ch)
                }
            }
            if (empty > 0) sb.append(empty)
            sb.toString()
        }
        return "${rankStrings.joinToString("/")} ${position.sideToMove} ${position.castling} ${position.enPassant} ${position.halfMoveClock} ${position.fullMoveNumber}"
    }

    const val STARTING_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
}
