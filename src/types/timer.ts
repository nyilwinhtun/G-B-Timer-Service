export type StationStatus = 'IDLE' | 'RUNNING' | 'PAUSED' | 'COMPLETED';
export type GameStationType = 'ps4' | 'ps5' | 'computer';
export type PoolTableSize = 'small' | 'large';
export type PoolMode = 'TIMER' | 'GAME';
export type PosCategory = 'ALL' | 'DRINKS' | 'SNACKS' | 'BEER' | 'LIQUOR' | 'CIGARETTE';
export type ProductCategory = Exclude<PosCategory, 'ALL'>;
export type ThemeMode = 'dark' | 'light' | 'emerald' | 'ocean';
export type Language = 'my' | 'en';
export type TabId = 'ps4' | 'pool' | 'pos' | 'analytics' | 'players';
export type StationCategory = 'ps4' | 'pool';
export type AlarmTone = 'classic' | 'digital' | 'chime';
export type PlayerHistoryType = 'add' | 'deduct' | 'set' | 'session_start' | 'session_refund';

export interface PlayerHistoryEntry {
  id: string;
  timestamp: number;
  type: PlayerHistoryType;
  deltaSeconds: number;
  balanceAfterSeconds: number;
  stationName?: string;
  note?: string;
}

export interface Player {
  id: string;
  name: string;
  phone?: string;
  note?: string;
  /** Remaining prepaid time in seconds */
  balanceSeconds: number;
  createdAt: number;
  updatedAt: number;
  history: PlayerHistoryEntry[];
}

export interface ThemePalette {
  id: ThemeMode;
  label: string;
  isLight: boolean;
  /** Ambient background glow orbs */
  glowPrimary: string;
  glowSecondary: string;
  /** Glassmorphism surface cards & headers */
  surfaceCard: string;
  surfaceSubtle: string;
  surfaceModal: string;
  surfaceNav: string;
  surfaceInput: string;
  /** Active station card border + glow */
  activeCard: string;
  /** Primary accent text & icons */
  accentText: string;
  accentTextStrong: string;
  accentDot: string;
  /** Soft accent badge / button (translucent) */
  accentSoftBtn: string;
  accentSoftActive: string;
  /** Solid accent button / pill */
  accentSolidBtn: string;
  /** Primary CTA gradient button */
  accentGradientBtn: string;
  /** Chart bar gradient */
  chartBarGradient: string;
  /** Logo shadow */
  logoShadow: string;
  /** CircularTimerRing active SVG stroke & glow */
  ringStroke: string;
  ringGlow: string;
  ringRunningText: string;
  /** Theme selector swatch indicator */
  swatchDot: string;
}

export const THEME_PALETTES: Record<ThemeMode, ThemePalette> = {
  dark: {
    id: 'dark',
    label: 'OLED Dark',
    isLight: false,
    glowPrimary: 'bg-cyan-500/10',
    glowSecondary: 'bg-emerald-500/10',
    surfaceCard: 'bg-white/5 border-white/10',
    surfaceSubtle: 'bg-black/30 border-white/10',
    surfaceModal: 'bg-[#070b14]/95 border-white/10 text-white',
    surfaceNav: 'bg-[#03050a]/90 border-white/10',
    surfaceInput: 'bg-white/5 border-white/10 text-white focus:border-cyan-400',
    activeCard:
      'bg-white/[0.06] border-cyan-400/40 shadow-[0_0_30px_-8px_rgba(6,182,212,0.35)]',
    accentText: 'text-cyan-400',
    accentTextStrong: 'text-cyan-300',
    accentDot: 'bg-cyan-400',
    accentSoftBtn:
      'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border-cyan-400/30',
    accentSoftActive:
      'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.25)]',
    accentSolidBtn: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 border-cyan-400',
    accentGradientBtn:
      'bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 shadow-cyan-500/20',
    chartBarGradient: 'bg-gradient-to-t from-cyan-500 to-emerald-400',
    logoShadow: 'shadow-cyan-500/20',
    ringStroke: '#06b6d4',
    ringGlow: 'rgba(6, 182, 212, 0.45)',
    ringRunningText: 'text-white',
    swatchDot: 'bg-cyan-400',
  },
  light: {
    id: 'light',
    label: 'Light',
    isLight: true,
    glowPrimary: 'bg-cyan-500/5',
    glowSecondary: 'bg-emerald-500/5',
    surfaceCard: 'bg-white/90 border-slate-200/90 shadow-sm',
    surfaceSubtle: 'bg-slate-100/80 border-slate-200/80',
    surfaceModal: 'bg-white border-slate-200 text-slate-900',
    surfaceNav: 'bg-white/90 border-slate-200/90 shadow-lg',
    surfaceInput: 'bg-slate-50 border-slate-200 text-slate-900 focus:border-cyan-500',
    activeCard:
      'bg-white/95 border-cyan-500/60 shadow-lg shadow-cyan-500/10',
    accentText: 'text-cyan-600',
    accentTextStrong: 'text-cyan-700',
    accentDot: 'bg-cyan-500',
    accentSoftBtn:
      'bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 border-cyan-500/30',
    accentSoftActive:
      'bg-cyan-500/20 border-cyan-500 text-cyan-800 shadow-[0_0_12px_rgba(8,145,178,0.2)]',
    accentSolidBtn: 'bg-cyan-600 hover:bg-cyan-500 text-white border-cyan-600',
    accentGradientBtn:
      'bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 shadow-cyan-500/20',
    chartBarGradient: 'bg-gradient-to-t from-cyan-600 to-emerald-500',
    logoShadow: 'shadow-cyan-500/20',
    ringStroke: '#0891b2',
    ringGlow: 'rgba(8, 145, 178, 0.35)',
    ringRunningText: 'text-cyan-700',
    swatchDot: 'bg-slate-300',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    isLight: false,
    glowPrimary: 'bg-emerald-500/15',
    glowSecondary: 'bg-teal-500/15',
    surfaceCard: 'bg-emerald-950/35 border-emerald-500/20',
    surfaceSubtle: 'bg-emerald-950/50 border-emerald-500/20',
    surfaceModal: 'bg-[#031a13]/95 border-emerald-500/25 text-emerald-50',
    surfaceNav: 'bg-[#02140f]/90 border-emerald-500/20',
    surfaceInput:
      'bg-emerald-950/40 border-emerald-500/25 text-emerald-50 focus:border-emerald-400',
    activeCard:
      'bg-emerald-950/50 border-emerald-400/50 shadow-[0_0_30px_-8px_rgba(16,185,129,0.45)]',
    accentText: 'text-emerald-400',
    accentTextStrong: 'text-emerald-300',
    accentDot: 'bg-emerald-400',
    accentSoftBtn:
      'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-400/30',
    accentSoftActive:
      'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]',
    accentSolidBtn:
      'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-400',
    accentGradientBtn:
      'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-emerald-500/25',
    chartBarGradient: 'bg-gradient-to-t from-emerald-500 to-teal-300',
    logoShadow: 'shadow-emerald-500/25',
    ringStroke: '#10b981',
    ringGlow: 'rgba(16, 185, 129, 0.5)',
    ringRunningText: 'text-emerald-100',
    swatchDot: 'bg-emerald-400',
  },
  ocean: {
    id: 'ocean',
    label: 'Ocean',
    isLight: false,
    glowPrimary: 'bg-sky-500/15',
    glowSecondary: 'bg-indigo-500/15',
    surfaceCard: 'bg-sky-950/35 border-sky-500/20',
    surfaceSubtle: 'bg-sky-950/50 border-sky-500/20',
    surfaceModal: 'bg-[#041827]/95 border-sky-500/25 text-sky-50',
    surfaceNav: 'bg-[#03111c]/90 border-sky-500/20',
    surfaceInput:
      'bg-sky-950/40 border-sky-500/25 text-sky-50 focus:border-sky-400',
    activeCard:
      'bg-sky-950/50 border-sky-400/50 shadow-[0_0_30px_-8px_rgba(56,189,248,0.45)]',
    accentText: 'text-sky-400',
    accentTextStrong: 'text-sky-300',
    accentDot: 'bg-sky-400',
    accentSoftBtn:
      'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border-sky-400/30',
    accentSoftActive:
      'bg-sky-500/20 border-sky-400 text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.3)]',
    accentSolidBtn: 'bg-sky-500 hover:bg-sky-400 text-slate-950 border-sky-400',
    accentGradientBtn:
      'bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white shadow-sky-500/25',
    chartBarGradient: 'bg-gradient-to-t from-sky-500 to-indigo-400',
    logoShadow: 'shadow-sky-500/25',
    ringStroke: '#38bdf8',
    ringGlow: 'rgba(56, 189, 248, 0.5)',
    ringRunningText: 'text-sky-100',
    swatchDot: 'bg-sky-400',
  },
};

export interface OrderItem {
  id: number;
  name: string;
  price: number;
  qty: number;
}

export interface ProductItem {
  id: number;
  name: string;
  price: number;
  category: ProductCategory;
}

export interface TimerPreset {
  id: string;
  label: string;
  durationSeconds: number;
  category?: StationCategory | 'all';
}

export interface BaseStationTimer {
  id: number;
  name: string;
  status: StationStatus;
  /** Accumulated elapsed milliseconds before the current running segment */
  accumulatedMs: number;
  /** Epoch timestamp (Date.now()) when current RUNNING segment started, or null if IDLE/PAUSED */
  lastStartedAt: number | null;
  /** Derived total elapsed seconds for UI display and billing */
  elapsedSeconds: number;
  /** Optional target countdown preset in seconds (null or 0 for open-ended count-up) */
  targetDurationSeconds: number | null;
  /** Epoch timestamp (Date.now()) when the countdown target will reach 00:00 while RUNNING, or null */
  endTime?: number | null;
  /** Paused remaining seconds when a countdown timer is paused, or null */
  pausedRemainingSeconds?: number | null;
  /** Formatted local start time string (e.g. "02:30 PM") */
  startTime: string | null;
  /** Epoch timestamp when session first started */
  sessionStartedAt: number | null;
  /** Whether completion alert has already fired for the current target duration */
  alertFired?: boolean;
  /** Whether the continuous alarm is currently ringing for this station */
  alarmRinging?: boolean;
  /** Optional assigned regular player ID for Time Bank sessions */
  assignedPlayerId?: string;
  /** Allocated prepaid time in seconds deducted at session start */
  sessionAllocatedSeconds?: number;
  orders: OrderItem[];
}

export interface GameStation extends BaseStationTimer {
  kind: 'game';
  stationType: GameStationType;
}

export interface PoolTable extends BaseStationTimer {
  kind: 'pool';
  tableSize: PoolTableSize;
  mode: PoolMode;
  gamesPlayed: number;
}

export type AnyStation = GameStation | PoolTable;

export interface TimerHistoryLog {
  id: string;
  stationId: number;
  stationName: string;
  category: StationCategory;
  subType: GameStationType | PoolTableSize;
  mode: PoolMode;
  startTime: string | null;
  startedAt: number | null;
  endedAt: number;
  elapsedSeconds: number;
  gamesPlayed: number;
  timeCost: number;
  orderCost: number;
  grandTotal: number;
  orders: OrderItem[];
  printed: boolean;
}

export interface TimerSettings {
  shopName: string;
  ps4Rate: number;
  ps5Rate: number;
  computerRate: number;
  poolRate: number;
  poolSmallRate: number;
  poolLargeRate: number;
  poolGameRate: number;
  theme: ThemeMode;
  lang: Language;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  uiSoundEnabled: boolean;
  uiVibrationEnabled: boolean;
  buttonSoundEnabled: boolean;
  buttonVibrationEnabled: boolean;
  alarmTone: AlarmTone;
  soundVolume: number;
  wakeLockEnabled: boolean;
}

export interface RevenueStats {
  totalRevenueToday: number;
  gameRevenueToday: number;
  posRevenueToday: number;
  weeklyData: [number, number, number, number, number, number, number];
  hourlyData: [number, number, number, number, number, number, number, number];
}

export interface PersistedTimerStore {
  version: number;
  settings: TimerSettings;
  presets: TimerPreset[];
  history: TimerHistoryLog[];
  ps4Stations: GameStation[];
  poolTables: PoolTable[];
  products: ProductItem[];
  revenue: RevenueStats;
  players: Player[];
}

export interface BackupDataPayload {
  version: number;
  exportedAt: string;
  settings: TimerSettings;
  presets: TimerPreset[];
  history: TimerHistoryLog[];
  ps4Stations?: GameStation[];
  poolTables?: PoolTable[];
  products?: ProductItem[];
  revenue?: RevenueStats;
  players: Player[];
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  shopName: 'Game & Billiards Timer',
  ps4Rate: 4000,
  ps5Rate: 5000,
  computerRate: 3000,
  poolRate: 5000,
  poolSmallRate: 4000,
  poolLargeRate: 6000,
  poolGameRate: 1500,
  theme: 'dark',
  lang: 'my',
  soundEnabled: true,
  vibrationEnabled: true,
  uiSoundEnabled: false,
  uiVibrationEnabled: false,
  buttonSoundEnabled: false,
  buttonVibrationEnabled: false,
  alarmTone: 'classic',
  soundVolume: 1.0,
  wakeLockEnabled: true,
};

export const DEFAULT_TIMER_PRESETS: TimerPreset[] = [
  { id: 'preset-30m', label: '30 Min', durationSeconds: 30 * 60, category: 'all' },
  { id: 'preset-1h', label: '1 Hour', durationSeconds: 60 * 60, category: 'all' },
  { id: 'preset-2h', label: '2 Hours', durationSeconds: 2 * 60 * 60, category: 'all' },
  { id: 'preset-3h', label: '3 Hours', durationSeconds: 3 * 60 * 60, category: 'all' },
];

export const DEFAULT_PS4_STATIONS: GameStation[] = [
  {
    id: 101,
    kind: 'game',
    name: 'TV - 1 (PS4)',
    stationType: 'ps4',
    status: 'IDLE',
    accumulatedMs: 0,
    lastStartedAt: null,
    elapsedSeconds: 0,
    targetDurationSeconds: null,
    startTime: null,
    sessionStartedAt: null,
    alertFired: false,
    orders: [],
  },
  {
    id: 102,
    kind: 'game',
    name: 'Computer - 1',
    stationType: 'computer',
    status: 'IDLE',
    accumulatedMs: 0,
    lastStartedAt: null,
    elapsedSeconds: 0,
    targetDurationSeconds: null,
    startTime: null,
    sessionStartedAt: null,
    alertFired: false,
    orders: [],
  },
];

export const DEFAULT_POOL_TABLES: PoolTable[] = [
  {
    id: 201,
    kind: 'pool',
    name: 'ခုံသေး - ၁',
    tableSize: 'small',
    status: 'IDLE',
    mode: 'TIMER',
    accumulatedMs: 0,
    lastStartedAt: null,
    elapsedSeconds: 0,
    targetDurationSeconds: null,
    gamesPlayed: 0,
    startTime: null,
    sessionStartedAt: null,
    alertFired: false,
    orders: [],
  },
  {
    id: 202,
    kind: 'pool',
    name: 'ခုံကြီး - ၁',
    tableSize: 'large',
    status: 'IDLE',
    mode: 'TIMER',
    accumulatedMs: 0,
    lastStartedAt: null,
    elapsedSeconds: 0,
    targetDurationSeconds: null,
    gamesPlayed: 0,
    startTime: null,
    sessionStartedAt: null,
    alertFired: false,
    orders: [],
  },
];

export const DEFAULT_PRODUCTS: ProductItem[] = [
  { id: 1, name: 'Coca Cola', price: 1500, category: 'DRINKS' },
  { id: 2, name: 'မာမာခေါက်ဆွဲ', price: 2000, category: 'SNACKS' },
  { id: 3, name: 'Myanmar Beer', price: 3500, category: 'BEER' },
  { id: 4, name: 'Black Special Whisky', price: 15000, category: 'LIQUOR' },
  { id: 5, name: 'Red Ruby ဆေးလိပ်', price: 2500, category: 'CIGARETTE' },
];

export const DEFAULT_REVENUE_STATS: RevenueStats = {
  totalRevenueToday: 0,
  gameRevenueToday: 0,
  posRevenueToday: 0,
  weeklyData: [0, 0, 0, 0, 0, 0, 0],
  hourlyData: [0, 0, 0, 10000, 25000, 45000, 80000, 60000],
};
