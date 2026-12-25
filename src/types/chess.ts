export type AssistantState =
  | 'IDLE'
  | 'SCANNING'
  | 'BOARD_FOUND'
  | 'BOARD_NOT_FOUND'
  | 'COLOR_SELECTION'
  | 'READY'
  | 'ANALYZING'
  | 'STOPPED'
  | 'ERROR';

export type PlayerColor = 'w' | 'b';

export type Language = 'en' | 'uz' | 'ru';

export type ThemeMode = 'dark' | 'light';

export type AppView = 'analysis' | 'vision' | 'history' | 'android' | 'settings';

export type MoveClassification =
  | 'book'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface AppSettings {
  bubbleSize: number; // px (44 - 72)
  bubbleOpacity: number; // 0.5 - 1.0
  theme: ThemeMode;
  language: Language;
  confidenceThreshold: number; // 40 - 95 (%)
  engineDepth: number; // 1 - 5 (browser interactive speed)
  multiPv: number; // 1 - 3
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  localOnlyPrivacy: boolean;
  playerColor: PlayerColor;
  showArrows: boolean;
  showThreatArrow: boolean;
  showCoordinates: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  bubbleSize: 54,
  bubbleOpacity: 0.94,
  theme: 'dark',
  language: 'en',
  confidenceThreshold: 62,
  engineDepth: 10,
  multiPv: 3,
  soundEnabled: true,
  vibrationEnabled: true,
  localOnlyPrivacy: true,
  playerColor: 'w',
  showArrows: true,
  showThreatArrow: false,
  showCoordinates: true,
};

export interface EngineLine {
  rank: number;
  moveUci: string;
  moveSan: string;
  from: string;
  to: string;
  promotion?: string;
  scoreCp: number; // from White perspective
  mateIn: number | null; // positive = White mates, negative = Black mates
  pvSan: string[];
  pvUci: string[];
  depth: number;
  explanation: string;
}

export interface AnalysisResult {
  fen: string;
  turn: PlayerColor;
  depth: number;
  nodes: number;
  timeMs: number;
  lines: EngineLine[];
  bestMove: EngineLine | null;
  threatMove: EngineLine | null;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  scoreCp: number;
  mateIn: number | null;
}

export interface MoveReviewEntry {
  ply: number;
  moveNumber: number;
  color: PlayerColor;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  evalBefore: number;
  evalAfter: number;
  bestMoveSan: string;
  cpLoss: number;
  classification: MoveClassification;
  explanation: string;
}

export interface OpeningInfo {
  eco: string;
  name: string;
  moves: string;
}

export interface SavedGame {
  id: string;
  title: string;
  date: string;
  pgn: string;
  fen: string;
  opening: string;
  eco: string;
  movesCount: number;
  playerColor: PlayerColor;
  result: string;
  white?: string;
  black?: string;
  blunders?: number;
  mistakes?: number;
}

export interface DetectionRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SquareSample {
  row: number;
  col: number;
  meanLuma: number;
  stdLuma: number;
  expectedLight: boolean;
  matchesPolarity: boolean;
}

export interface DetectionResult {
  detected: boolean;
  confidence: number; // 0..100
  rect: DetectionRect | null;
  edgeAlignmentScore: number; // 0..100
  checkerboardScore: number; // 0..100
  aspectRatioScore: number; // 0..100
  contrastRatio: number;
  imageWidth: number;
  imageHeight: number;
  processingMs: number;
  squares: SquareSample[];
  message: string;
  pieceModelAvailable: boolean;
  notes: string[];
}
