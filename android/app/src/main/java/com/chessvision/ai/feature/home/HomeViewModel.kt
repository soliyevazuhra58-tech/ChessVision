package com.chessvision.ai.feature.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.chessvision.ai.ChessVisionApp
import com.chessvision.ai.chess.FenCodec
import com.chessvision.ai.core.model.AnalysisSnapshot
import com.chessvision.ai.core.model.AppSettings
import com.chessvision.ai.core.model.PlayerColor
import com.chessvision.ai.core.state.AssistantStateMachine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class HomeViewModel(private val app: ChessVisionApp) : ViewModel() {

    val stateMachine = AssistantStateMachine()
    val assistantState = stateMachine.state

    val settings: StateFlow<AppSettings> = app.settingsRepository.settings.stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5_000),
        AppSettings()
    )

    private val _currentFen = MutableStateFlow(FenCodec.STARTING_FEN)
    val currentFen: StateFlow<String> = _currentFen.asStateFlow()

    private val _analysis = MutableStateFlow<AnalysisSnapshot?>(null)
    val analysis: StateFlow<AnalysisSnapshot?> = _analysis.asStateFlow()

    private val _statusMessage = MutableStateFlow("Ready for offline practice analysis.")
    val statusMessage: StateFlow<String> = _statusMessage.asStateFlow()

    fun confirmPlayerColor(color: PlayerColor) {
        stateMachine.confirmColor(color)
        viewModelScope.launch {
            app.settingsRepository.update { it.copy(playerColor = color) }
        }
    }

    fun analyzeCurrentPosition() {
        val fen = _currentFen.value
        val valid = FenCodec.parse(fen)
        if (valid.isFailure) {
            stateMachine.fail(valid.exceptionOrNull()?.message ?: "Invalid FEN")
            return
        }
        stateMachine.startAnalyzing()
        viewModelScope.launch {
            val engine = app.stockfishEngine
            if (!engine.isAvailable.value) {
                val boot = engine.start()
                if (boot.isFailure) {
                    _statusMessage.value = boot.exceptionOrNull()?.message ?: "Stockfish unavailable"
                    stateMachine.fail(_statusMessage.value)
                    return@launch
                }
            }
            val result = engine.analyzeFen(
                fen = fen,
                depth = settings.value.stockfishDepth,
                multiPv = settings.value.multiPv
            )
            result.onSuccess { snapshot ->
                _analysis.value = snapshot
                _statusMessage.value = "Depth ${snapshot.depth} analysis ready."
                stateMachine.returnToIdle()
            }.onFailure { err ->
                _statusMessage.value = err.message ?: "Analysis failed"
                stateMachine.fail(_statusMessage.value)
            }
        }
    }

    fun stopAll() {
        app.stockfishEngine.stopSearch()
        stateMachine.stopAll()
        _statusMessage.value = "All processing stopped."
    }

    fun updateSettings(transform: (AppSettings) -> AppSettings) {
        viewModelScope.launch { app.settingsRepository.update(transform) }
    }

    override fun onCleared() {
        app.stockfishEngine.shutdown()
        super.onCleared()
    }

    companion object {
        fun factory(app: ChessVisionApp): ViewModelProvider.Factory =
            object : ViewModelProvider.Factory {
                @Suppress("UNCHECKED_CAST")
                override fun <T : ViewModel> create(modelClass: Class<T>): T {
                    return HomeViewModel(app) as T
                }
            }
    }
}
