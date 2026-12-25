package com.chessvision.ai.chess

/**
 * Tracks consecutive recognized board positions and filters single-frame glitches.
 */
class MoveTracker(private val stabilityFrames: Int = 2) {

    data class SquareDelta(
        val rank: Int,
        val file: Int,
        val before: Char,
        val after: Char
    )

    private var committedFen: String? = null
    private var pendingFen: String? = null
    private var pendingCount: Int = 0

    fun submitFrame(fen: String): Pair<String?, List<SquareDelta>> {
        val parsed = FenCodec.parse(fen).getOrNull() ?: return Pair(null, emptyList())
        val normalized = FenCodec.encode(parsed)

        if (committedFen == null) {
            committedFen = normalized
            return Pair(normalized, emptyList())
        }

        if (normalized == committedFen) {
            pendingFen = null
            pendingCount = 0
            return Pair(null, emptyList())
        }

        if (pendingFen == normalized) {
            pendingCount++
        } else {
            pendingFen = normalized
            pendingCount = 1
        }

        if (pendingCount >= stabilityFrames) {
            val prev = FenCodec.parse(committedFen!!).getOrThrow()
            val deltas = diffBoards(prev.board, parsed.board)
            committedFen = normalized
            pendingFen = null
            pendingCount = 0
            return Pair(normalized, deltas)
        }

        return Pair(null, emptyList())
    }

    fun reset() {
        committedFen = null
        pendingFen = null
        pendingCount = 0
    }

    companion object {
        fun diffBoards(before: Array<CharArray>, after: Array<CharArray>): List<SquareDelta> {
            val changes = mutableListOf<SquareDelta>()
            for (r in 0 until 8) {
                for (f in 0 until 8) {
                    if (before[r][f] != after[r][f]) {
                        changes.add(SquareDelta(r, f, before[r][f], after[r][f]))
                    }
                }
            }
            return changes
        }
    }
}
