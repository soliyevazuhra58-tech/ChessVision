package com.chessvision.ai.vision

import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import java.nio.FloatBuffer

/**
 * ONNX Runtime integration for 13-class square piece classification.
 * Expected asset path: app/src/main/assets/models/chess_piece_classifier.onnx
 * Input shape: [1, 3, 64, 64] float32 normalized to [0, 1].
 *
 * If the trained model is absent, returns ModelUnavailable instead of
 * fabricating piece classifications.
 */
class PieceClassifier(private val context: Context) {

    sealed class ClassificationResult {
        data class Success(val label: String, val confidence: Float) : ClassificationResult()
        data object ModelUnavailable : ClassificationResult()
        data class Error(val message: String) : ClassificationResult()
    }

    private var ortEnv: OrtEnvironment? = null
    private var ortSession: OrtSession? = null

    val labels = listOf(
        "empty",
        "P", "N", "B", "R", "Q", "K",
        "p", "n", "b", "r", "q", "k"
    )

    fun initialize(): Boolean {
        return try {
            context.assets.open(MODEL_ASSET_PATH).use { stream ->
                val bytes = stream.readBytes()
                ortEnv = OrtEnvironment.getEnvironment()
                ortSession = ortEnv?.createSession(bytes)
                true
            }
        } catch (_: Exception) {
            false
        }
    }

    fun classifySquare(squareBitmap: Bitmap): ClassificationResult {
        val env = ortEnv ?: return ClassificationResult.ModelUnavailable
        val session = ortSession ?: return ClassificationResult.ModelUnavailable

        return try {
            val resized = Bitmap.createScaledBitmap(squareBitmap, INPUT_SIZE, INPUT_SIZE, true)
            val buffer = FloatBuffer.allocate(3 * INPUT_SIZE * INPUT_SIZE)

            // CHW layout
            for (c in 0 until 3) {
                for (y in 0 until INPUT_SIZE) {
                    for (x in 0 until INPUT_SIZE) {
                        val px = resized.getPixel(x, y)
                        val v = when (c) {
                            0 -> Color.red(px) / 255f
                            1 -> Color.green(px) / 255f
                            else -> Color.blue(px) / 255f
                        }
                        buffer.put(v)
                    }
                }
            }
            buffer.rewind()
            if (resized !== squareBitmap) resized.recycle()

            val shape = longArrayOf(1, 3, INPUT_SIZE.toLong(), INPUT_SIZE.toLong())
            OnnxTensor.createTensor(env, buffer, shape).use { tensor ->
                session.run(mapOf(session.inputNames.first() to tensor)).use { results ->
                    @Suppress("UNCHECKED_CAST")
                    val logits = (results[0].value as Array<FloatArray>)[0]
                    var bestIdx = 0
                    var bestVal = Float.NEGATIVE_INFINITY
                    for (i in logits.indices) {
                        if (logits[i] > bestVal) {
                            bestVal = logits[i]
                            bestIdx = i
                        }
                    }
                    ClassificationResult.Success(labels.getOrElse(bestIdx) { "empty" }, bestVal)
                }
            }
        } catch (e: Exception) {
            ClassificationResult.Error(e.message ?: "Inference failed")
        }
    }

    fun close() {
        ortSession?.close()
        ortSession = null
        ortEnv?.close()
        ortEnv = null
    }

    companion object {
        const val MODEL_ASSET_PATH = "models/chess_piece_classifier.onnx"
        const val INPUT_SIZE = 64
    }
}
