# ChessVision AI — Android Studio Project (Kotlin + Jetpack Compose)

Offline-first floating chess analysis assistant for **practice, custom boards, computer-bot training where permitted, and post-game review**.

> **Fair-play policy:** ChessVision AI does not automate clicks or execute moves on third-party chess apps, and does not provide engine overlays during live rated games on Chess.com or other competitive platforms.

## Module Architecture

```
app/src/main/java/com/chessvision/ai/
├── ChessVisionApp.kt              # Application entry & notification channels
├── MainActivity.kt                # Compose host & MediaProjection/overlay permissions
├── core/
│   ├── model/AssistantState.kt    # 9 assistant states, PlayerColor, AnalysisSnapshot
│   └── state/AssistantStateMachine.kt
├── permissions/
│   └── PermissionManager.kt       # SYSTEM_ALERT_WINDOW, MediaProjection, notifications
├── overlay/
│   └── FloatingOverlayService.kt  # Draggable glassmorphism bubble (Android 14+ FGS)
├── vision/
│   ├── MediaProjectionCapture.kt  # Single-frame MediaProjection + ImageReader capture
│   ├── BoardDetector.kt           # OpenCV 8x8 grid detection & orientation pipeline
│   └── PieceClassifier.kt         # ONNX Runtime classifier interface
├── chess/
│   ├── FenCodec.kt                # FEN parsing, validation, and matrix conversion
│   └── MoveTracker.kt             # Consecutive frame diff tracker & noise recovery
├── engine/
│   └── StockfishUciEngine.kt      # Native Stockfish UCI process wrapper
├── data/
│   ├── database/GameDatabase.kt   # Room database for saved analyses & PGN history
│   └── repository/SettingsRepository.kt # Jetpack DataStore preferences
└── feature/
    ├── theme/Theme.kt             # Material 3 dark & light palettes
    ├── home/HomeViewModel.kt      # MVVM ViewModel
    ├── home/HomeScreen.kt
    ├── detection/ColorSelectionDialog.kt
    ├── analysis/AnalysisBoardComposable.kt
    └── settings/SettingsScreen.kt
```

## Required External Assets (Honest Integration Points)

To keep the repository clean and avoid fabricating computer-vision predictions or embedding unverified binaries, supply these two external artifacts before building a release APK:

### 1. Stockfish Native Android Binary (`libstockfish.so`)
1. Cross-compile Stockfish for `arm64-v8a` (and optionally `armeabi-v7a`) using the Android NDK (`r26d+`):
   ```bash
   git clone https://github.com/official-stockfish/Stockfish.git
   cd Stockfish/src
   make build ARCH=armv8 COMP=ndk
   ```
2. Rename the compiled binary to `libstockfish.so` and place it at:
   ```
   app/src/main/jniLibs/arm64-v8a/libstockfish.so
   ```
3. `packagingOptions.jniLibs.useLegacyPackaging = true` in `app/build.gradle.kts` ensures Android extracts the executable to `applicationInfo.nativeLibraryDir/libstockfish.so`.

### 2. Trained Piece Classifier Model (`chess_piece_classifier.onnx`)
1. Train a 13-class square classifier (`empty`, `wP`, `wN`, `wB`, `wR`, `wQ`, `wK`, `bP`, `bN`, `bB`, `bR`, `bQ`, `bK`) on 64×64 RGB square crops from diverse digital chessboards (e.g., MobileNetV3-Small or compact ResNet).
2. Export to ONNX (opset 17, float32 input shape `[1, 3, 64, 64]`, normalized `[0,1]`).
3. Place the model at:
   ```
   app/src/main/assets/models/chess_piece_classifier.onnx
   ```
4. If the model file is missing, `PieceClassifier.kt` safely returns `ClassificationResult.ModelUnavailable` instead of fabricating piece labels.

### 3. OpenCV Android SDK
Include OpenCV (`org.opencv:opencv:4.9.0` or local AAR module `:opencv`) if you enable full homography perspective warping inside `BoardDetector.kt`.

## Building the APK

1. Open this folder in **Android Studio Koala (2024.1.1+)**.
2. Let Gradle sync with JDK 17 and Android SDK 34/35.
3. Run unit tests:
   ```bash
   ./gradlew testDebugUnitTest
   ```
4. Build debug APK:
   ```bash
   ./gradlew assembleDebug
   ```
   Output: `app/build/outputs/apk/debug/app-debug.apk`
5. Build signed release APK:
   Configure a keystore in `local.properties` or Android Studio → **Build → Generate Signed Bundle / APK**, then run:
   ```bash
   ./gradlew assembleRelease
   ```

## Android 14+ Foreground Service Notes
- `FOREGROUND_SERVICE_MEDIA_PROJECTION` is declared in `AndroidManifest.xml`.
- `FloatingOverlayService` never stores or uploads screen frames; pressing **STOP** immediately tears down the `VirtualDisplay`, stops `MediaProjection`, cancels Stockfish coroutines, and releases all `Image` buffers.

## Supported Languages
- English (`res/values/strings.xml`)
- Uzbek (`res/values-uz/strings.xml`)
- Russian (`res/values-ru/strings.xml`)
