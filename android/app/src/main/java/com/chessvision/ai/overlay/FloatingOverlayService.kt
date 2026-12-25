package com.chessvision.ai.overlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.PixelFormat
import android.os.Build
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat
import androidx.lifecycle.LifecycleService
import com.chessvision.ai.MainActivity
import com.chessvision.ai.R
import com.chessvision.ai.core.model.AssistantState
import com.chessvision.ai.core.state.AssistantStateMachine
import kotlin.math.abs

/**
 * Android foreground service hosting the draggable circular floating bubble
 * using SYSTEM_ALERT_WINDOW and handling Android 14+ mediaProjection lifecycle.
 */
class FloatingOverlayService : LifecycleService() {

    private lateinit var windowManager: WindowManager
    private var bubbleView: View? = null
    private var panelView: LinearLayout? = null
    private val stateMachine = AssistantStateMachine()

    override fun onCreate() {
        super.onCreate()
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        createNotificationChannel()
        startForegroundCompat()
        attachFloatingBubble()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        super.onStartCommand(intent, flags, startId)
        when (intent?.action) {
            ACTION_STOP -> stopAssistantCompletely()
            ACTION_UPDATE_STATUS -> {
                val label = intent.getStringExtra(EXTRA_STATUS_LABEL)
                if (!label.isNullOrBlank()) {
                    panelView?.findViewWithTag<TextView>("status")?.text = label
                }
            }
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        removeOverlayViews()
        stateMachine.stopAll()
        super.onDestroy()
    }

    private fun startForegroundCompat() {
        val stopIntent = PendingIntent.getService(
            this,
            1,
            Intent(this, FloatingOverlayService::class.java).apply { action = ACTION_STOP },
            PendingIntent.FLAG_IMMUTABLE
        )
        val openIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE
        )

        val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_view)
            .setContentTitle(getString(R.string.overlay_notification_title))
            .setContentText(getString(R.string.overlay_notification_text))
            .setContentIntent(openIntent)
            .setOngoing(true)
            .addAction(0, getString(R.string.action_stop), stopIntent)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }
    }

    private fun attachFloatingBubble() {
        val density = resources.displayMetrics.density
        val sizePx = (56 * density).toInt()

        val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            sizePx,
            sizePx,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = (resources.displayMetrics.widthPixels - sizePx - (16 * density).toInt()).coerceAtLeast(0)
            y = (220 * density).toInt()
        }

        val bubble = TextView(this).apply {
            text = "♔"
            textSize = 22f
            gravity = Gravity.CENTER
            setBackgroundColor(0xDD151A22.toInt())
            setTextColor(0xFFF1F5F9.toInt())
            alpha = 0.94f
            elevation = 8 * density
        }

        var initialX = 0
        var initialY = 0
        var touchX = 0f
        var touchY = 0f
        var moved = false

        bubble.setOnTouchListener { _, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initialX = params.x
                    initialY = params.y
                    touchX = event.rawX
                    touchY = event.rawY
                    moved = false
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = (event.rawX - touchX).toInt()
                    val dy = (event.rawY - touchY).toInt()
                    if (abs(dx) > 8 || abs(dy) > 8) moved = true
                    params.x = initialX + dx
                    params.y = initialY + dy
                    runCatching { windowManager.updateViewLayout(bubble, params) }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) toggleControlPanel(params.x, params.y + sizePx + (8 * density).toInt())
                    true
                }
                else -> false
            }
        }

        bubbleView = bubble
        runCatching { windowManager.addView(bubble, params) }
    }

    private fun toggleControlPanel(x: Int, y: Int) {
        if (panelView != null) {
            runCatching { windowManager.removeView(panelView) }
            panelView = null
            return
        }

        val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val panel = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(24, 20, 24, 20)
            setBackgroundColor(0xF0151A22.toInt())
        }

        val statusView = TextView(this).apply {
            tag = "status"
            text = "${getString(R.string.action_status)}: ${stateMachine.state.value.name}"
            setTextColor(0xFF10B981.toInt())
            textSize = 12f
        }
        panel.addView(statusView)

        panel.addView(Button(this).apply {
            text = getString(R.string.action_start)
            setOnClickListener {
                stateMachine.startScanning()
                statusView.text = "${getString(R.string.action_status)}: ${AssistantState.SCANNING.name}"
            }
        })

        panel.addView(Button(this).apply {
            text = getString(R.string.action_stop)
            setOnClickListener { stopAssistantCompletely() }
        })

        panel.addView(Button(this).apply {
            text = getString(R.string.action_settings)
            setOnClickListener {
                startActivity(
                    Intent(this@FloatingOverlayService, MainActivity::class.java)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                )
            }
        })

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            this.x = x.coerceAtLeast(16)
            this.y = y.coerceAtLeast(48)
        }

        panelView = panel
        runCatching { windowManager.addView(panel, params) }
    }

    private fun stopAssistantCompletely() {
        stateMachine.stopAll()
        removeOverlayViews()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun removeOverlayViews() {
        panelView?.let { runCatching { windowManager.removeView(it) } }
        panelView = null
        bubbleView?.let { runCatching { windowManager.removeView(it) } }
        bubbleView = null
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                getString(R.string.overlay_channel_name),
                NotificationManager.IMPORTANCE_LOW
            )
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(channel)
        }
    }

    companion object {
        const val CHANNEL_ID = "chessvision_overlay_channel"
        const val NOTIFICATION_ID = 1042
        const val ACTION_STOP = "com.chessvision.ai.ACTION_STOP"
        const val ACTION_UPDATE_STATUS = "com.chessvision.ai.ACTION_UPDATE_STATUS"
        const val EXTRA_STATUS_LABEL = "extra_status_label"
    }
}
