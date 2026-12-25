package com.chessvision.ai

import com.chessvision.ai.chess.FenCodec
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class FenCodecTest {

    @Test
    fun parsesAndRoundTripsStartingFen() {
        val result = FenCodec.parse(FenCodec.STARTING_FEN)
        assertTrue(result.isSuccess)
        val encoded = FenCodec.encode(result.getOrThrow())
        assertEquals(FenCodec.STARTING_FEN, encoded)
    }

    @Test
    fun rejectsMissingKing() {
        val noWhiteKing = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQ1BNR w KQkq - 0 1"
        assertTrue(FenCodec.parse(noWhiteKing).isFailure)
    }

    @Test
    fun rejectsWrongRankCount() {
        val shortFen = "rnbqkbnr/pppppppp/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
        assertTrue(FenCodec.parse(shortFen).isFailure)
    }
}
