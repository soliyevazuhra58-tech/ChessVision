package com.chessvision.ai.core.state

import com.chessvision.ai.core.model.AssistantState
import com.chessvision.ai.core.model.PlayerColor
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Deterministic finite state machine coordinating overlay lifecycle,
 * MediaProjection scanning, color selection, and Stockfish analysis.
 */
class AssistantStateMachine {
    private val _state = MutableStateFlow(AssistantState.IDLE)
    val state: StateFlow<AssistantState> = _state.asStateFlow()

    private val _selectedColor = MutableStateFlow<PlayerColor?>(null)
    val selectedColor: StateFlow<PlayerColor?> = _selectedColor.asStateFlow()

    private val _lastError = MutableStateFlow<String?>(null)
    val lastError: StateFlow<String?> = _lastError.asStateFlow()

    fun startScanning() {
        _lastError.value = null
        _state.value = AssistantState.SCANNING
    }

    fun onDetectionComplete(found: Boolean) {
        if (_state.value == AssistantState.STOPPED) return
        _state.value = if (found) AssistantState.BOARD_FOUND else AssistantState.BOARD_NOT_FOUND
    }

    fun requestColorSelection() {
        if (_state.value == AssistantState.BOARD_FOUND || _state.value == AssistantState.READY) {
            _state.value = AssistantState.COLOR_SELECTION
        }
    }

    fun confirmColor(color: PlayerColor) {
        _selectedColor.value = color
        _state.value = AssistantState.READY
    }

    fun startAnalyzing() {
        if (_state.value == AssistantState.READY || _state.value == AssistantState.ANALYZING) {
            _lastError.value = null
            _state.value = AssistantState.ANALYZING
        }
    }

    /**
     * Immediately halts all active workflows regardless of current state.
     */
    fun stopAll() {
        _lastError.value = null
        _state.value = AssistantState.STOPPED
    }

    fun returnToIdle() {
        _lastError.value = null
        _state.value = AssistantState.IDLE
    }

    fun fail(message: String) {
        _lastError.value = message
        _state.value = AssistantState.ERROR
    }
}
