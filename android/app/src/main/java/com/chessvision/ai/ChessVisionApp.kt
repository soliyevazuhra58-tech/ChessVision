package com.chessvision.ai

import android.app.Application
import com.chessvision.ai.data.database.GameDatabase
import com.chessvision.ai.data.repository.SettingsRepository
import com.chessvision.ai.engine.StockfishUciEngine

class ChessVisionApp : Application() {
    val database by lazy { GameDatabase.getInstance(this) }
    val settingsRepository by lazy { SettingsRepository(this) }
    val stockfishEngine by lazy { StockfishUciEngine(this) }
}
