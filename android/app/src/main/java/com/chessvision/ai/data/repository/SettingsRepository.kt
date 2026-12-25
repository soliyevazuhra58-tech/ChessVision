package com.chessvision.ai.data.repository

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.chessvision.ai.core.model.AppLanguage
import com.chessvision.ai.core.model.AppSettings
import com.chessvision.ai.core.model.PlayerColor
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "chessvision_settings")

class SettingsRepository(private val context: Context) {

    private object Keys {
        val BUBBLE_SIZE = intPreferencesKey("bubble_size_dp")
        val BUBBLE_OPACITY = floatPreferencesKey("bubble_opacity")
        val DARK_THEME = booleanPreferencesKey("dark_theme")
        val LANGUAGE = stringPreferencesKey("language_code")
        val CONFIDENCE = intPreferencesKey("confidence_threshold")
        val DEPTH = intPreferencesKey("stockfish_depth")
        val MULTI_PV = intPreferencesKey("multi_pv")
        val SOUND = booleanPreferencesKey("sound_feedback")
        val VIBRATION = booleanPreferencesKey("vibration_feedback")
        val LOCAL_ONLY = booleanPreferencesKey("local_only_privacy")
        val PLAYER_COLOR = stringPreferencesKey("player_color")
    }

    val settings: Flow<AppSettings> = context.dataStore.data.map { prefs ->
        AppSettings(
            bubbleSizeDp = prefs[Keys.BUBBLE_SIZE] ?: 56,
            bubbleOpacity = prefs[Keys.BUBBLE_OPACITY] ?: 0.94f,
            darkTheme = prefs[Keys.DARK_THEME] ?: true,
            language = AppLanguage.entries.firstOrNull { it.code == prefs[Keys.LANGUAGE] } ?: AppLanguage.ENGLISH,
            confidenceThreshold = prefs[Keys.CONFIDENCE] ?: 62,
            stockfishDepth = prefs[Keys.DEPTH] ?: 14,
            multiPv = prefs[Keys.MULTI_PV] ?: 3,
            soundFeedback = prefs[Keys.SOUND] ?: true,
            vibrationFeedback = prefs[Keys.VIBRATION] ?: true,
            localOnlyPrivacy = prefs[Keys.LOCAL_ONLY] ?: true,
            playerColor = if (prefs[Keys.PLAYER_COLOR] == "b") PlayerColor.BLACK else PlayerColor.WHITE
        )
    }

    suspend fun update(transform: (AppSettings) -> AppSettings) {
        context.dataStore.edit { prefs ->
            val current = AppSettings(
                bubbleSizeDp = prefs[Keys.BUBBLE_SIZE] ?: 56,
                bubbleOpacity = prefs[Keys.BUBBLE_OPACITY] ?: 0.94f,
                darkTheme = prefs[Keys.DARK_THEME] ?: true,
                language = AppLanguage.entries.firstOrNull { it.code == prefs[Keys.LANGUAGE] } ?: AppLanguage.ENGLISH,
                confidenceThreshold = prefs[Keys.CONFIDENCE] ?: 62,
                stockfishDepth = prefs[Keys.DEPTH] ?: 14,
                multiPv = prefs[Keys.MULTI_PV] ?: 3,
                soundFeedback = prefs[Keys.SOUND] ?: true,
                vibrationFeedback = prefs[Keys.VIBRATION] ?: true,
                localOnlyPrivacy = prefs[Keys.LOCAL_ONLY] ?: true,
                playerColor = if (prefs[Keys.PLAYER_COLOR] == "b") PlayerColor.BLACK else PlayerColor.WHITE
            )
            val next = transform(current)
            prefs[Keys.BUBBLE_SIZE] = next.bubbleSizeDp
            prefs[Keys.BUBBLE_OPACITY] = next.bubbleOpacity
            prefs[Keys.DARK_THEME] = next.darkTheme
            prefs[Keys.LANGUAGE] = next.language.code
            prefs[Keys.CONFIDENCE] = next.confidenceThreshold
            prefs[Keys.DEPTH] = next.stockfishDepth
            prefs[Keys.MULTI_PV] = next.multiPv
            prefs[Keys.SOUND] = next.soundFeedback
            prefs[Keys.VIBRATION] = next.vibrationFeedback
            prefs[Keys.LOCAL_ONLY] = next.localOnlyPrivacy
            prefs[Keys.PLAYER_COLOR] = next.playerColor.fenChar.toString()
        }
    }

    suspend fun reset() {
        context.dataStore.edit { it.clear() }
    }
}
