import type { AssistantState, Language } from '../types/chess';

export interface Translations {
  nav: {
    analysis: string;
    vision: string;
    history: string;
    android: string;
    settings: string;
    downloadZip: string;
  };
  states: Record<AssistantState, string>;
  floating: {
    start: string;
    stop: string;
    settings: string;
    status: string;
    expand: string;
    collapse: string;
    dragHint: string;
    playingAs: string;
    white: string;
    black: string;
    practiceNote: string;
  };
  colorModal: {
    question: string;
    subtitle: string;
    whiteOption: string;
    blackOption: string;
    rememberNote: string;
  };
  detection: {
    title: string;
    subtitle: string;
    notFound: string;
    found: string;
    uploadBtn: string;
    captureScreenBtn: string;
    testBoardBtn: string;
    runScanBtn: string;
    sendToAnalysis: string;
    confidence: string;
    edgeScore: string;
    checkerScore: string;
    aspectScore: string;
    processingTime: string;
    pieceModelNoticeTitle: string;
    pieceModelNoticeBody: string;
    manualEditorTitle: string;
    manualEditorHint: string;
    resetBoard: string;
    clearBoard: string;
    startingPos: string;
    emptyStateTitle: string;
    emptyStateBody: string;
    validFen: string;
    invalidFen: string;
    flipOrientation: string;
    thresholdLabel: string;
    stopCapture: string;
  };
  analysis: {
    title: string;
    eval: string;
    depth: string;
    nodes: string;
    bestMove: string;
    alternatives: string;
    moveHistory: string;
    opening: string;
    reviewGame: string;
    reviewing: string;
    importPgn: string;
    loadSample: string;
    saveGame: string;
    resetBoard: string;
    flipBoard: string;
    undoMove: string;
    playMove: string;
    whyGood: string;
    noMovesYet: string;
    fenLabel: string;
    applyFen: string;
    turnWhite: string;
    turnBlack: string;
    check: string;
    checkmate: string;
    stalemate: string;
    draw: string;
    engineLabel: string;
    practiceBanner: string;
    pgnModalTitle: string;
    pgnPlaceholder: string;
    importBtn: string;
    cancel: string;
    blunders: string;
    mistakes: string;
    inaccuracies: string;
    accuracyNote: string;
  };
  history: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyBody: string;
    openAnalysis: string;
    exportPgn: string;
    deleteGame: string;
    moves: string;
  };
  android: {
    title: string;
    subtitle: string;
    downloadBtn: string;
    copyCode: string;
    copied: string;
    filesLabel: string;
    buildChecklistTitle: string;
    honestyNote: string;
  };
  settings: {
    title: string;
    subtitle: string;
    overlayGroup: string;
    bubbleSize: string;
    bubbleOpacity: string;
    appearanceGroup: string;
    theme: string;
    dark: string;
    light: string;
    language: string;
    playerColor: string;
    engineGroup: string;
    confidenceThreshold: string;
    stockfishDepth: string;
    multiPv: string;
    showArrows: string;
    showThreatArrow: string;
    showCoordinates: string;
    feedbackGroup: string;
    soundFeedback: string;
    vibrationFeedback: string;
    privacyGroup: string;
    localOnlyPrivacy: string;
    localOnlyDesc: string;
    clearHistoryBtn: string;
    resetBtn: string;
    savedToast: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    nav: {
      analysis: 'Analysis',
      vision: 'Vision',
      history: 'History',
      android: 'Android',
      settings: 'Settings',
      downloadZip: 'Download ZIP',
    },
    states: {
      IDLE: 'IDLE',
      SCANNING: 'SCANNING',
      BOARD_FOUND: 'BOARD FOUND',
      BOARD_NOT_FOUND: 'BOARD NOT FOUND',
      COLOR_SELECTION: 'COLOR SELECTION',
      READY: 'READY',
      ANALYZING: 'ANALYZING',
      STOPPED: 'STOPPED',
      ERROR: 'ERROR',
    },
    floating: {
      start: 'Start',
      stop: 'Stop',
      settings: 'Settings',
      status: 'Status',
      expand: 'Open assistant panel',
      collapse: 'Collapse panel',
      dragHint: 'Drag anywhere on screen',
      playingAs: 'Side',
      white: 'White',
      black: 'Black',
      practiceNote: 'Practice & offline analysis only',
    },
    colorModal: {
      question: 'Which side are you playing?',
      subtitle: 'Choose your perspective to orient the board and move suggestions.',
      whiteOption: 'White',
      blackOption: 'Black',
      rememberNote: 'Saved for this session. You can switch sides anytime in Settings.',
    },
    detection: {
      title: 'Board Detection Pipeline',
      subtitle: 'Upload a screenshot or capture a frame to run local 8x8 grid geometry analysis.',
      notFound: 'No chessboard found. Please open a chessboard.',
      found: 'Chessboard detected successfully!',
      uploadBtn: 'Upload Image',
      captureScreenBtn: 'Capture Screen',
      testBoardBtn: 'Load Sample Board',
      runScanBtn: 'Scan Frame',
      sendToAnalysis: 'Open in Analysis',
      confidence: 'Confidence',
      edgeScore: 'Edge Grid Alignment',
      checkerScore: 'Checkerboard Polarity',
      aspectScore: 'Square Aspect Ratio',
      processingTime: 'Processing Time',
      pieceModelNoticeTitle: 'ONNX piece classifier not bundled in browser',
      pieceModelNoticeBody:
        'Grid geometry detection runs live on your image pixels. Automated piece recognition requires the trained chess_piece_classifier.onnx model (documented in the Android project vision/ module). Use the manual square editor below to set or correct pieces and validate the FEN.',
      manualEditorTitle: 'Manual Position Editor',
      manualEditorHint: 'Select a piece below and tap any square to place or clear it.',
      resetBoard: 'Reset Position',
      clearBoard: 'Clear',
      startingPos: 'Starting Setup',
      emptyStateTitle: 'No frame loaded yet',
      emptyStateBody: 'Upload a PNG/JPG screenshot of a chessboard, capture your screen, or generate a clean test board to inspect the real 8x8 detector.',
      validFen: 'Valid legal FEN position',
      invalidFen: 'Position needs fixing',
      flipOrientation: 'Flip Side',
      thresholdLabel: 'Detection Threshold',
      stopCapture: 'Stop Capture',
    },
    analysis: {
      title: 'Analysis Dashboard',
      eval: 'Evaluation',
      depth: 'Depth',
      nodes: 'Nodes',
      bestMove: 'Best Move',
      alternatives: 'Alternative Lines',
      moveHistory: 'Move History',
      opening: 'Opening',
      reviewGame: 'Review Game',
      reviewing: 'Reviewing...',
      importPgn: 'Import PGN',
      loadSample: 'Sample Games',
      saveGame: 'Save',
      resetBoard: 'Reset',
      flipBoard: 'Flip',
      undoMove: 'Undo',
      playMove: 'Play',
      whyGood: 'Why this move works',
      noMovesYet: 'Make a move on the board or import a PGN game to inspect lines.',
      fenLabel: 'FEN Position',
      applyFen: 'Apply',
      turnWhite: 'White to move',
      turnBlack: 'Black to move',
      check: 'Check',
      checkmate: 'Checkmate',
      stalemate: 'Stalemate',
      draw: 'Draw',
      engineLabel: 'Stockfish 19 WASM',
      practiceBanner: 'Offline practice, custom boards, and post-game review powered by real Stockfish 19 WASM.',
      pgnModalTitle: 'Import PGN Game',
      pgnPlaceholder: 'Paste PGN notation here...',
      importBtn: 'Load Game',
      cancel: 'Cancel',
      blunders: 'Blunders',
      mistakes: 'Mistakes',
      inaccuracies: 'Inaccuracies',
      accuracyNote: 'Classifications based on centipawn loss at depth',
    },
    history: {
      title: 'Game History',
      subtitle: 'Locally stored analyses and imported PGN reviews.',
      searchPlaceholder: 'Search by title, opening, or player...',
      emptyTitle: 'No saved games yet',
      emptyBody: 'Save a position from the Analysis dashboard or import a PGN game to build your offline archive.',
      openAnalysis: 'Analyze',
      exportPgn: 'Export PGN',
      deleteGame: 'Delete',
      moves: 'moves',
    },
    android: {
      title: 'Android Studio Project',
      subtitle: 'Complete modular Kotlin + Jetpack Compose project with floating overlay, MediaProjection, OpenCV/ONNX interfaces, Stockfish UCI bridge, Room database, and unit tests.',
      downloadBtn: 'Download Android Project ZIP',
      copyCode: 'Copy',
      copied: 'Copied',
      filesLabel: 'Project Files',
      buildChecklistTitle: 'External Binary & Model Checklist',
      honestyNote: 'This web environment previews the interactive chess engine and grid detector. To build the installable APK, download the ZIP and open it in Android Studio.',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Configure the floating assistant, engine strength, language, and local privacy controls.',
      overlayGroup: 'Floating Overlay',
      bubbleSize: 'Floating Bubble Size',
      bubbleOpacity: 'Floating Bubble Opacity',
      appearanceGroup: 'Appearance & Language',
      theme: 'Theme',
      dark: 'Dark',
      light: 'Light',
      language: 'Language',
      playerColor: 'Default Player Side',
      engineGroup: 'Detection & Engine',
      confidenceThreshold: 'Recognition Confidence Threshold',
      stockfishDepth: 'Analysis Depth',
      multiPv: 'Alternative Lines (Multi-PV)',
      showArrows: 'Show Move Arrows',
      showThreatArrow: 'Show Opponent Threat Arrow',
      showCoordinates: 'Show Board Coordinates',
      feedbackGroup: 'Feedback',
      soundFeedback: 'Sound Feedback',
      vibrationFeedback: 'Vibration Feedback',
      privacyGroup: 'Privacy & Data',
      localOnlyPrivacy: 'Local-Only Processing',
      localOnlyDesc: 'Keep screen frames and board positions strictly on device. Never upload screenshots without consent.',
      clearHistoryBtn: 'Clear Saved History',
      resetBtn: 'Reset Settings',
      savedToast: 'Settings updated',
    },
  },
  uz: {
    nav: {
      analysis: 'Tahlil',
      vision: 'Aniqlash',
      history: 'Tarix',
      android: 'Android',
      settings: 'Sozlamalar',
      downloadZip: 'ZIP yuklash',
    },
    states: {
      IDLE: 'KUTISH',
      SCANNING: 'SKANERLASH',
      BOARD_FOUND: 'TAXTA TOPILDI',
      BOARD_NOT_FOUND: 'TAXTA TOPILMADI',
      COLOR_SELECTION: 'RANGLAR TANLOVI',
      READY: 'TAYYOR',
      ANALYZING: 'TAHLIL QILISH',
      STOPPED: 'TO‘XTATILDI',
      ERROR: 'XATOLIK',
    },
    floating: {
      start: 'Boshlash',
      stop: 'To‘xtatish',
      settings: 'Sozlamalar',
      status: 'Holat',
      expand: 'Yordamchi panelni ochish',
      collapse: 'Panelni yopish',
      dragHint: 'Ekran bo‘ylab istalgan joyga suring',
      playingAs: 'Tomon',
      white: 'Oq',
      black: 'Qora',
      practiceNote: 'Faqat mashq va oflayn tahlil uchun',
    },
    colorModal: {
      question: 'Qaysi tomonda o‘ynayapsiz?',
      subtitle: 'Taxta yo‘nalishi va yurish tavsiyalari uchun tomoningizni tanlang.',
      whiteOption: 'Oq',
      blackOption: 'Qora',
      rememberNote: 'Joriy sessiya uchun eslab qolinadi. Sozlamalarda o‘zgartirish mumkin.',
    },
    detection: {
      title: 'Taxta aniqlash tizimi',
      subtitle: 'Mahalliy 8x8 katakli to‘rni aniqlash uchun skrinshot yuklang yoki ekran kadrini oling.',
      notFound: 'Shaxmat taxtasi topilmadi. Iltimos, shaxmat taxtasini oching.',
      found: 'Shaxmat taxtasi muvaffaqiyatli aniqlandi!',
      uploadBtn: 'Rasm yuklash',
      captureScreenBtn: 'Ekranni olish',
      testBoardBtn: 'Namuna taxta',
      runScanBtn: 'Kadrni skanerlash',
      sendToAnalysis: 'Tahlilga yuborish',
      confidence: 'Ishonchlilik',
      edgeScore: 'To‘r chiziqlari mosligi',
      checkerScore: 'Kataklar kontrasti',
      aspectScore: 'Kvadrat nisbati',
      processingTime: 'Qayta ishlash vaqti',
      pieceModelNoticeTitle: 'ONNX donalarni aniqlash modeli brauzerga kiritilmagan',
      pieceModelNoticeBody:
        '8x8 taxta to‘rini aniqlash to‘g‘ridan-to‘g‘ri rasm piksellarida ishlaydi. Donalarni avtomatik tanish uchun o‘qitilgan chess_piece_classifier.onnx modeli kerak. Quyidagi muharrirda kataklarni qo‘lda to‘g‘rilashingiz mumkin.',
      manualEditorTitle: 'Qo‘lda pozitsiya muharriri',
      manualEditorHint: 'Quyidan donani tanlab, istalgan katakka qo‘ying yoki tozalang.',
      resetBoard: 'Qayta tiklash',
      clearBoard: 'Tozalash',
      startingPos: 'Boshlang‘ich holat',
      emptyStateTitle: 'Hali kadr yuklanmagan',
      emptyStateBody: 'PNG/JPG skrinshot yuklang, ekranni oling yoki haqiqiy 8x8 aniqlashni sinash uchun namuna taxta yarating.',
      validFen: 'To‘g‘ri qonuniy FEN pozitsiyasi',
      invalidFen: 'Pozitsiyani to‘g‘rilash kerak',
      flipOrientation: 'Tomonni aylantirish',
      thresholdLabel: 'Aniqlash chegarasi',
      stopCapture: 'To‘xtatish',
    },
    analysis: {
      title: 'Tahlil paneli',
      eval: 'Baholash',
      depth: 'Chuqurlik',
      nodes: 'Tugunlar',
      bestMove: 'Eng yaxshi yurish',
      alternatives: 'Muqobil variantlar',
      moveHistory: 'Yurishlar tarixi',
      opening: 'Debyut',
      reviewGame: 'O‘yinni tekshirish',
      reviewing: 'Tekshirilmoqda...',
      importPgn: 'PGN import',
      loadSample: 'Namuna o‘yinlar',
      saveGame: 'Saqlash',
      resetBoard: 'Boshiga',
      flipBoard: 'Aylantirish',
      undoMove: 'Ortga',
      playMove: 'O‘ynash',
      whyGood: 'Nega bu yurish yaxshi',
      noMovesYet: 'Variantlarni ko‘rish uchun yurish qiling yoki PGN yuklang.',
      fenLabel: 'FEN pozitsiyasi',
      applyFen: 'Qo‘llash',
      turnWhite: 'Oqlar yurishi',
      turnBlack: 'Qoralar yurishi',
      check: 'Shoh',
      checkmate: 'Mot',
      stalemate: 'Pat',
      draw: 'Durang',
      engineLabel: 'Stockfish 19 WASM',
      practiceBanner: 'Haqiqiy Stockfish 19 WASM asosidagi oflayn mashq, maxsus taxtalar va o‘yindan keyingi tahlil.',
      pgnModalTitle: 'PGN o‘yinini import qilish',
      pgnPlaceholder: 'PGN matnini shu yerga qo‘ying...',
      importBtn: 'Yuklash',
      cancel: 'Bekor qilish',
      blunders: 'Qo‘pol xatolar',
      mistakes: 'Xatolar',
      inaccuracies: 'Noaniqliklar',
      accuracyNote: 'Baholash chuqurlik bo‘yicha santipeshka yo‘qotilishiga asoslangan',
    },
    history: {
      title: 'O‘yinlar tarixi',
      subtitle: 'Qurilmada saqlangan tahlillar va import qilingan PGN o‘yinlar.',
      searchPlaceholder: 'Nom, debyut yoki o‘yinchi bo‘yicha qidirish...',
      emptyTitle: 'Saqlangan o‘yinlar yo‘q',
      emptyBody: 'Tahlil panelidan pozitsiyani saqlang yoki PGN o‘yinini import qiling.',
      openAnalysis: 'Tahlil qilish',
      exportPgn: 'PGN eksport',
      deleteGame: 'O‘chirish',
      moves: 'yurish',
    },
    android: {
      title: 'Android Studio loyihasi',
      subtitle: 'Suzuvchi oyna, MediaProjection, OpenCV/ONNX interfeyslari, Stockfish UCI ko‘prigi, Room ma’lumotlar bazasi va testlarga ega to‘liq Kotlin + Jetpack Compose loyihasi.',
      downloadBtn: 'Android loyihasini ZIP yuklash',
      copyCode: 'Nusxalash',
      copied: 'Nusxalandi',
      filesLabel: 'Loyiha fayllari',
      buildChecklistTitle: 'Tashqi binar va model ro‘yxati',
      honestyNote: 'Veb muhit interaktiv tahlil va to‘r aniqlashni namoyish etadi. APK yig‘ish uchun ZIP yuklab, Android Studio da oching.',
    },
    settings: {
      title: 'Sozlamalar',
      subtitle: 'Suzuvchi yordamchi, dvigatel kuchi, til va maxfiylik parametrlarini sozlang.',
      overlayGroup: 'Suzuvchi oyna',
      bubbleSize: 'Suzuvchi tugma o‘lchami',
      bubbleOpacity: 'Shaffoflik darajasi',
      appearanceGroup: 'Ko‘rinish va til',
      theme: 'Mavzu',
      dark: 'Tungi',
      light: 'Kunduzgi',
      language: 'Til',
      playerColor: 'Standart tomon',
      engineGroup: 'Aniqlash va dvigatel',
      confidenceThreshold: 'Ishonchlilik chegarasi',
      stockfishDepth: 'Tahlil chuqurligi',
      multiPv: 'Muqobil variantlar (Multi-PV)',
      showArrows: 'Yurish strelkalarini ko‘rsatish',
      showThreatArrow: 'Raqib tahdidi strelkasi',
      showCoordinates: 'Koordinatalarni ko‘rsatish',
      feedbackGroup: 'Qayta aloqa',
      soundFeedback: 'Ovozli bildirishnoma',
      vibrationFeedback: 'Tebranish',
      privacyGroup: 'Maxfiylik va ma’lumotlar',
      localOnlyPrivacy: 'Faqat mahalliy qayta ishlash',
      localOnlyDesc: 'Skrinshotlar faqat qurilmada qayta ishlanadi va roziliksiz yuklanmaydi.',
      clearHistoryBtn: 'Tarixni tozalash',
      resetBtn: 'Sozlamalarni tiklash',
      savedToast: 'Sozlamalar saqlandi',
    },
  },
  ru: {
    nav: {
      analysis: 'Анализ',
      vision: 'Распознавание',
      history: 'История',
      android: 'Android',
      settings: 'Настройки',
      downloadZip: 'Скачать ZIP',
    },
    states: {
      IDLE: 'ОЖИДАНИЕ',
      SCANNING: 'СКАНИРОВАНИЕ',
      BOARD_FOUND: 'ДОСКА НАЙДЕНА',
      BOARD_NOT_FOUND: 'ДОСКА НЕ НАЙДЕНА',
      COLOR_SELECTION: 'ВЫБОР ЦВЕТА',
      READY: 'ГОТОВО',
      ANALYZING: 'АНАЛИЗ',
      STOPPED: 'ОСТАНОВЛЕНО',
      ERROR: 'ОШИБКА',
    },
    floating: {
      start: 'Старт',
      stop: 'Стоп',
      settings: 'Настройки',
      status: 'Статус',
      expand: 'Открыть панель ассистента',
      collapse: 'Свернуть панель',
      dragHint: 'Перетаскивайте в любое место экрана',
      playingAs: 'Сторона',
      white: 'Белые',
      black: 'Чёрные',
      practiceNote: 'Только для практики и офлайн-анализа',
    },
    colorModal: {
      question: 'За какую сторону вы играете?',
      subtitle: 'Выберите цвет фигур для ориентации доски и подсказок.',
      whiteOption: 'Белые',
      blackOption: 'Чёрные',
      rememberNote: 'Сохраняется для текущей сессии. Изменить можно в настройках.',
    },
    detection: {
      title: 'Детекция шахматной доски',
      subtitle: 'Загрузите скриншот или захватите экран для локального поиска сетки 8x8.',
      notFound: 'Шахматная доска не найдена. Пожалуйста, откройте шахматную доску.',
      found: 'Шахматная доска успешно обнаружена!',
      uploadBtn: 'Загрузить изображение',
      captureScreenBtn: 'Захват экрана',
      testBoardBtn: 'Тестовая доска',
      runScanBtn: 'Сканировать кадр',
      sendToAnalysis: 'Открыть в анализе',
      confidence: 'Уверенность',
      edgeScore: 'Совпадение сетки',
      checkerScore: 'Чередование клеток',
      aspectScore: 'Пропорции квадрата',
      processingTime: 'Время обработки',
      pieceModelNoticeTitle: 'ONNX-модель фигур не встроена в браузер',
      pieceModelNoticeBody:
        'Поиск геометрии сетки 8x8 выполняется реально по пикселям изображения. Для автоматической классификации фигур требуется обученная модель chess_piece_classifier.onnx (см. модуль vision/ в Android-проекте). Используйте редактор клеток ниже для ручной расстановки.',
      manualEditorTitle: 'Ручной редактор позиции',
      manualEditorHint: 'Выберите фигуру и нажмите на нужную клетку для установки или очистки.',
      resetBoard: 'Сбросить позицию',
      clearBoard: 'Очистить',
      startingPos: 'Начальная позиция',
      emptyStateTitle: 'Кадр ещё не загружен',
      emptyStateBody: 'Загрузите PNG/JPG скриншот доски, выполните захват экрана или создайте тестовую доску для проверки алгоритма 8x8.',
      validFen: 'Корректная позиция FEN',
      invalidFen: 'Позицию нужно исправить',
      flipOrientation: 'Перевернуть сторону',
      thresholdLabel: 'Порог детекции',
      stopCapture: 'Остановить',
    },
    analysis: {
      title: 'Панель анализа',
      eval: 'Оценка',
      depth: 'Глубина',
      nodes: 'Узлы',
      bestMove: 'Лучший ход',
      alternatives: 'Альтернативные линии',
      moveHistory: 'История ходов',
      opening: 'Дебют',
      reviewGame: 'Обзор партии',
      reviewing: 'Анализ...',
      importPgn: 'Импорт PGN',
      loadSample: 'Примеры партий',
      saveGame: 'Сохранить',
      resetBoard: 'Сброс',
      flipBoard: 'Перевернуть',
      undoMove: 'Назад',
      playMove: 'Сыграть',
      whyGood: 'Почему этот ход сильный',
      noMovesYet: 'Сделайте ход на доске или импортируйте PGN для расчёта линий.',
      fenLabel: 'Позиция FEN',
      applyFen: 'Применить',
      turnWhite: 'Ход белых',
      turnBlack: 'Ход чёрных',
      check: 'Шах',
      checkmate: 'Мат',
      stalemate: 'Пат',
      draw: 'Ничья',
      engineLabel: 'Stockfish 19 WASM',
      practiceBanner: 'Офлайн-практика, пользовательские доски и разбор партий на базе настоящего Stockfish 19 WASM.',
      pgnModalTitle: 'Импорт партии PGN',
      pgnPlaceholder: 'Вставьте нотацию PGN...',
      importBtn: 'Загрузить',
      cancel: 'Отмена',
      blunders: 'Зевки',
      mistakes: 'Ошибки',
      inaccuracies: 'Неточности',
      accuracyNote: 'Классификация по потере сантипешек на глубине',
    },
    history: {
      title: 'История партий',
      subtitle: 'Локально сохранённые анализы и импортированные PGN.',
      searchPlaceholder: 'Поиск по названию, дебюту или игроку...',
      emptyTitle: 'Нет сохранённых партий',
      emptyBody: 'Сохраните позицию из панели анализа или импортируйте PGN.',
      openAnalysis: 'Анализировать',
      exportPgn: 'Экспорт PGN',
      deleteGame: 'Удалить',
      moves: 'ходов',
    },
    android: {
      title: 'Проект Android Studio',
      subtitle: 'Модульный проект Kotlin + Jetpack Compose с плавающим оверлеем, MediaProjection, интерфейсами OpenCV/ONNX, мостом Stockfish UCI, базой Room и модульными тестами.',
      downloadBtn: 'Скачать Android-проект ZIP',
      copyCode: 'Копировать',
      copied: 'Скопировано',
      filesLabel: 'Файлы проекта',
      buildChecklistTitle: 'Внешние бинарники и модели',
      honestyNote: 'Веб-приложение демонстрирует живой движок и детектор сетки. Для сборки APK скачайте ZIP и откройте его в Android Studio.',
    },
    settings: {
      title: 'Настройки',
      subtitle: 'Настройте плавающий ассистент, силу движка, язык и конфиденциальность.',
      overlayGroup: 'Плавающее окно',
      bubbleSize: 'Размер плавающей кнопки',
      bubbleOpacity: 'Прозрачность кнопки',
      appearanceGroup: 'Оформление и язык',
      theme: 'Тема',
      dark: 'Тёмная',
      light: 'Светлая',
      language: 'Язык',
      playerColor: 'Сторона по умолчанию',
      engineGroup: 'Распознавание и движок',
      confidenceThreshold: 'Порог уверенности',
      stockfishDepth: 'Глубина анализа',
      multiPv: 'Альтернативные линии (Multi-PV)',
      showArrows: 'Показывать стрелки ходов',
      showThreatArrow: 'Стрелка угрозы соперника',
      showCoordinates: 'Показывать координаты',
      feedbackGroup: 'Отклик',
      soundFeedback: 'Звуковые сигналы',
      vibrationFeedback: 'Вибрация',
      privacyGroup: 'Приватность и данные',
      localOnlyPrivacy: 'Только локальная обработка',
      localOnlyDesc: 'Кадры экрана обрабатываются локально и никогда не загружаются без согласия.',
      clearHistoryBtn: 'Очистить историю',
      resetBtn: 'Сбросить настройки',
      savedToast: 'Настройки сохранены',
    },
  },
};
