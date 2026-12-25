package com.chessvision.ai

import android.content.Intent
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import com.chessvision.ai.feature.home.HomeScreen
import com.chessvision.ai.feature.home.HomeViewModel
import com.chessvision.ai.feature.theme.ChessVisionTheme
import com.chessvision.ai.overlay.FloatingOverlayService
import com.chessvision.ai.permissions.PermissionManager

class MainActivity : ComponentActivity() {
    private lateinit var permissionManager: PermissionManager

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        permissionManager = PermissionManager(this)

        setContent {
            val vm: HomeViewModel = viewModel(factory = HomeViewModel.factory(application as ChessVisionApp))
            val settings by vm.settings.collectAsState()

            ChessVisionTheme(darkTheme = settings.darkTheme) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    HomeScreen(
                        viewModel = vm,
                        onStartOverlay = {
                            if (!permissionManager.canDrawOverlays()) {
                                startActivity(permissionManager.createOverlayPermissionIntent())
                            } else {
                                val svc = Intent(this, FloatingOverlayService::class.java)
                                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                                    startForegroundService(svc)
                                } else {
                                    startService(svc)
                                }
                            }
                        },
                        onStopOverlay = {
                            val stopSvc = Intent(this, FloatingOverlayService::class.java).apply {
                                action = FloatingOverlayService.ACTION_STOP
                            }
                            startService(stopSvc)
                        }
                    )
                }
            }
        }
    }
}
