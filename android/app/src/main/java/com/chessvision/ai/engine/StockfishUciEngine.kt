package com.chessvision.ai.engine

import android.content.Context
import com.chessvision.ai.core.model.AnalysisSnapshot
import com.chessvision.ai.core.model.EngineLine
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import java.io.BufferedReader
import java.io.BufferedWriter
import java.io.File
import java.io.InputStreamReader
import java.io.OutputStreamWriter

/**
 * Native Stockfish UCI protocol wrapper.
 * Expects libstockfish.so inside app/src/main/jniLibs/<abi>/libstockfish.so
 * extracted via packagingOptions.jniLibs.useLegacyPackaging = true.
 */
class StockfishUciEngine(private val context: Context) {

    private var process: Process? = null
    private var writer: BufferedWriter? = null
    private var reader: BufferedReader? = null

    private val _isAvailable = MutableStateFlow(false)
    val isAvailable: StateFlow<Boolean> = _isAvailable.asStateFlow()

    suspend fun start(): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            val binary = File(context.applicationInfo.nativeLibraryDir, "libstockfish.so")
            if (!binary.exists() || !binary.canExecute()) {
                _isAvailable.value = false
                return@withContext Result.failure(
                    IllegalStateException(
                        "libstockfish.so not found in nativeLibraryDir. See README.md to bundle Stockfish."
                    )
                )
            }
            process = ProcessBuilder(binary.absolutePath)
                .redirectErrorStream(true)
                .start()
            writer = BufferedWriter(OutputStreamWriter(process!!.outputStream))
            reader = BufferedReader(InputStreamReader(process!!.inputStream))

            sendCommand("uci")
            waitForToken("uciok")
            sendCommand("isready")
            waitForToken("readyok")
            _isAvailable.value = true
            Result.success(Unit)
        } catch (e: Exception) {
            _isAvailable.value = false
            Result.failure(e)
        }
    }

    suspend fun analyzeFen(
        fen: String,
        depth: Int = 14,
        multiPv: Int = 3
    ): Result<AnalysisSnapshot> = withContext(Dispatchers.IO) {
        if (process == null) {
            return@withContext Result.failure(IllegalStateException("Stockfish engine not started"))
        }
        try {
            val linesMap = linkedMapOf<Int, EngineLine>()
            var lastNodes = 0L

            sendCommand("stop")
            sendCommand("setoption name MultiPV value ${multiPv.coerceIn(1, 5)}")
            sendCommand("position fen $fen")
            sendCommand("go depth ${depth.coerceIn(1, 24)}")

            while (true) {
                val raw = reader?.readLine() ?: break
                if (raw.startsWith("info ") && raw.contains(" pv ")) {
                    val parsed = parseInfoLine(raw)
                    if (parsed != null) {
                        linesMap[parsed.multiPvRank] = parsed
                    }
                    lastNodes = extractLong(raw, "nodes") ?: lastNodes
                } else if (raw.startsWith("bestmove ")) {
                    break
                }
            }

            Result.success(
                AnalysisSnapshot(
                    fen = fen,
                    depth = depth,
                    lines = linesMap.values.sortedBy { it.multiPvRank },
                    nodes = lastNodes
                )
            )
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    fun stopSearch() {
        runCatching { sendCommand("stop") }
    }

    fun shutdown() {
        runCatching {
            sendCommand("quit")
            writer?.close()
            reader?.close()
            process?.destroy()
        }
        writer = null
        reader = null
        process = null
        _isAvailable.value = false
    }

    private fun sendCommand(cmd: String) {
        writer?.apply {
            write(cmd)
            newLine()
            flush()
        }
    }

    private fun waitForToken(token: String) {
        while (true) {
            val line = reader?.readLine() ?: break
            if (line.trim() == token) break
        }
    }

    companion object {
        fun parseInfoLine(line: String): EngineLine? {
            if (!line.contains(" pv ")) return null
            val tokens = line.trim().split(Regex("\\s+"))
            val depth = tokenAfter(tokens, "depth")?.toIntOrNull() ?: return null
            val multiPv = tokenAfter(tokens, "multipv")?.toIntOrNull() ?: 1
            val pvIdx = tokens.indexOf("pv")
            if (pvIdx == -1 || pvIdx + 1 >= tokens.size) return null
            val pvMoves = tokens.subList(pvIdx + 1, tokens.size)

            val cp = tokenAfter(tokens, "cp")?.toIntOrNull()
            val mate = tokenAfter(tokens, "mate")?.toIntOrNull()

            return EngineLine(
                multiPvRank = multiPv,
                bestMoveUci = pvMoves.first(),
                scoreCp = cp,
                mateIn = mate,
                depth = depth,
                principalVariation = pvMoves
            )
        }

        private fun tokenAfter(tokens: List<String>, key: String): String? {
            val idx = tokens.indexOf(key)
            return if (idx != -1 && idx + 1 < tokens.size) tokens[idx + 1] else null
        }

        private fun extractLong(line: String, key: String): Long? {
            val tokens = line.trim().split(Regex("\\s+"))
            return tokenAfter(tokens, key)?.toLongOrNull()
        }
    }
}
