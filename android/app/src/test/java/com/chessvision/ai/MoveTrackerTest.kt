package com.chessvision.ai

import com.chessvision.ai.chess.FenCodec
import com.chessvision.ai.chess.MoveTracker
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MoveTrackerTest {

    @Test
    fun ignoresSingleGlitchFrameAndCommitsStableMove() {
        val tracker = MoveTracker(stabilityFrames = 2)
        val afterE4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"

        val (initial, _) = tracker.submitFrame(FenCodec.STARTING_FEN)
        assertEquals(FenCodec.STARTING_FEN, initial)

        // First sighting of e4 is debounced
        val (firstE4, deltas1) = tracker.submitFrame(afterE4)
        assertNull(firstE4)
        assertTrue(deltas1.isEmpty())

        // Second consecutive sighting commits move with 2 changed squares
        val (committedE4, deltas2) = tracker.submitFrame(afterE4)
        assertEquals(afterE4, committedE4)
        assertEquals(2, deltas2.size)
    }
}
