package com.chessvision.ai.vision

import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.os.Handler
import android.os.Looper
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Manages single-frame MediaProjection capture with explicit buffer cleanup.
 * Immediately stops projection and releases buffers when stop() is called.
 */
class MediaProjectionCapture(
    private val width: Int,
    private val height: Int,
    private val densityDpi: Int
) {
    private var mediaProjection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private val isActive = AtomicBoolean(false)

    private val callback = object : MediaProjection.Callback() {
        override fun onStop() {
            stop()
        }
    }

    fun attach(projection: MediaProjection) {
        stop()
        mediaProjection = projection
        projection.registerCallback(callback, Handler(Looper.getMainLooper()))
        imageReader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2)
        virtualDisplay = projection.createVirtualDisplay(
            "ChessVisionLocalCapture",
            width,
            height,
            densityDpi,
            DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
            imageReader?.surface,
            null,
            null
        )
        isActive.set(true)
    }

    fun captureLatestFrame(): Bitmap? {
        if (!isActive.get()) return null
        val image = imageReader?.acquireLatestImage() ?: return null
        return try {
            val plane = image.planes[0]
            val buffer = plane.buffer
            val pixelStride = plane.pixelStride
            val rowStride = plane.rowStride
            val rowPadding = rowStride - pixelStride * image.width

            val raw = Bitmap.createBitmap(
                image.width + rowPadding / pixelStride,
                image.height,
                Bitmap.Config.ARGB_8888
            )
            raw.copyPixelsFromBuffer(buffer)
            if (rowPadding == 0) raw else Bitmap.createBitmap(raw, 0, 0, image.width, image.height).also { raw.recycle() }
        } finally {
            image.close()
        }
    }

    fun stop() {
        isActive.set(false)
        virtualDisplay?.release()
        virtualDisplay = null
        imageReader?.close()
        imageReader = null
        mediaProjection?.unregisterCallback(callback)
        mediaProjection?.stop()
        mediaProjection = null
    }
}
