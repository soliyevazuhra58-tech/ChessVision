package com.chessvision.ai

import com.chessvision.ai.engine.StockfishUciEngine
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class StockfishUciParserTest {

    @Test
    fun parsesCentipawnMultiPvLine() {
        val raw = "info depth 14 seldepth 20 multipv 2 score cp 48 nodes 125000 nps 900000 pv d2d4 d7d5 c2c4"
        val line = StockfishUciEngine.parseInfoLine(raw)
        assertNotNull(line)
        assertEquals(2, line!!.multiPvRank)
        assertEquals(14, line.depth)
        assertEquals(48, line.scoreCp)
        assertNull(line.mateIn)
        assertEquals("d2d4", line.bestMoveUci)
        assertEquals(listOf("d2d4", "d7d5", "c2c4"), line.principalVariation)
    }

    @Test
    fun parsesMateScoreLine() {
        val raw = "info depth 12 multipv 1 score mate 3 nodes 80000 pv h5f7 e8d8 f7e6"
        val line = StockfishUciEngine.parseInfoLine(raw)
        assertNotNull(line)
        assertEquals(3, line!!.mateIn)
        assertNull(line.scoreCp)
        assertEquals("h5f7", line.bestMoveUci)
    }
}
