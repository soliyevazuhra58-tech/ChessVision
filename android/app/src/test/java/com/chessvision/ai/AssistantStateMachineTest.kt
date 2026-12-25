package com.chessvision.ai

import com.chessvision.ai.core.model.AssistantState
import com.chessvision.ai.core.model.PlayerColor
import com.chessvision.ai.core.state.AssistantStateMachine
import org.junit.Assert.assertEquals
import org.junit.Test

class AssistantStateMachineTest {

    @Test
    fun happyPathTransitionsThroughColorSelectionToAnalyzing() {
        val sm = AssistantStateMachine()
        assertEquals(AssistantState.IDLE, sm.state.value)

        sm.startScanning()
        assertEquals(AssistantState.SCANNING, sm.state.value)

        sm.onDetectionComplete(found = true)
        assertEquals(AssistantState.BOARD_FOUND, sm.state.value)

        sm.requestColorSelection()
        assertEquals(AssistantState.COLOR_SELECTION, sm.state.value)

        sm.confirmColor(PlayerColor.BLACK)
        assertEquals(AssistantState.READY, sm.state.value)
        assertEquals(PlayerColor.BLACK, sm.selectedColor.value)

        sm.startAnalyzing()
        assertEquals(AssistantState.ANALYZING, sm.state.value)
    }

    @Test
    fun stopOverridesDetectionAndHaltsWorkflow() {
        val sm = AssistantStateMachine()
        sm.startScanning()
        sm.stopAll()
        assertEquals(AssistantState.STOPPED, sm.state.value)

        // Late frame result must not overwrite STOPPED
        sm.onDetectionComplete(found = true)
        assertEquals(AssistantState.STOPPED, sm.state.value)
    }

    @Test
    fun boardNotFoundIsReportedCleanly() {
        val sm = AssistantStateMachine()
        sm.startScanning()
        sm.onDetectionComplete(found = false)
        assertEquals(AssistantState.BOARD_NOT_FOUND, sm.state.value)
    }
}
