# ChessVision AI

Offline-first chess analysis workbench powered by **Stockfish 19 WASM**, paired with a complete modular **Android Studio (Kotlin + Jetpack Compose)** floating chess assistant project.

> **Fair-play policy:** Intended strictly for offline practice, custom boards, computer-bot training where permitted, and post-game review. Does not automate clicks or overlay live rated third-party games.

## What Is Included

### 1. Live Web Application (`src/`, `public/stockfish/`, `server.ts`)
- **Real Stockfish 19 WASM** (`stockfish-19-lite-single.js` + `.wasm`, single-threaded, works offline without COOP/COEP headers) running in a Web Worker with live streaming depth, Multi-PV (1–3 lines), centipawn/mate evaluation bar, directional arrows, and immediate UCI `stop`.
- **Full Legal Chess & Game Review** (`chess.js`): castling, en passant, promotions, opening identification, PGN import/export, mistake & blunder detection, and local game history (`localStorage`).
- **Real 8×8 Grid Detector (`Vision`)**: pixel-level luminance parity & edge alignment detector on uploaded screenshots, screen captures, or synthetic test boards, plus a manual position editor & FEN legality checker.
- **Draggable Floating Bubble**: glassmorphic circular overlay with all 9 assistant states (`IDLE`, `SCANNING`, `BOARD_FOUND`, `BOARD_NOT_FOUND`, `COLOR_SELECTION`, `READY`, `ANALYZING`, `STOPPED`, `ERROR`).
- **Languages & Themes**: English, Uzbek, and Russian; Dark and Light modes.

### 2. Android Studio Project (`android/`)
- Kotlin + Jetpack Compose + Material 3 + Room + DataStore + MVVM.
- `FloatingOverlayService` (`SYSTEM_ALERT_WINDOW`, Android 14+ `FOREGROUND_SERVICE_MEDIA_PROJECTION`).
- `MediaProjectionCapture`, `BoardDetector`, `PieceClassifier` (ONNX Runtime interface), `FenCodec`, `MoveTracker`.
- `StockfishUciEngine` native UCI process wrapper (`libstockfish.so`).
- JUnit tests for FEN validation, state machine STOP handling, UCI info parsing, and move tracking.
- See `android/README.md` for adding `libstockfish.so` and `chess_piece_classifier.onnx`.

## Quick Start (Web)

```bash
npm install
npm run dev      # Express + Vite on http://localhost:3000
npm run lint     # TypeScript check
npm run build    # Production bundle in dist/
```

## GitHub Actions CI & APK Build

Pushing this repository to GitHub triggers `.github/workflows/build.yml`:
1. Lints and builds the web app (`dist/`).
2. Runs Android unit tests (`testDebugUnitTest`).
3. Builds and uploads `ChessVisionAI-debug-apk` under **Actions → Artifacts**.
