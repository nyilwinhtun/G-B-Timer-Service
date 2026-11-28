export type StationStatus = 'IDLE' | 'RUNNING' | 'PAUSED' | 'COMPLETED';
export type GameStationType = 'ps4' | 'ps5' | 'computer';
export type PoolTableSize = 'small' | 'large';
export type PoolMode = 'TIMER' | 'GAME';
export type PosCategory = 'ALL' | 'DRINKS' | 'SNACKS' | 'BEER' | 'LIQUOR' | 'CIGARETTE';
export type ProductCategory = Exclude<PosCategory, 'ALL'>;
export type ThemeMode = 'dark' | 'light' | 'emerald' | 'ocean';
export type Language = 'my' | 'en';
export type TabId = 'ps4' | 'pool' | 'pos' | 'analytics';
export type StationCategory = 'ps4' | 'pool';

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
  /** Formatted local start time string (e.g. "02:30 PM") */
  startTime: string | null;
  /** Epoch timestamp when session first started */
  sessionStartedAt: number | null;
  /** Whether completion alert has already fired for the current target duration */
  alertFired?: boolean;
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
  soundVolume: 0.7,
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
