import {
  AlarmTone,
  BackupDataPayload,
  DEFAULT_POOL_TABLES,
  DEFAULT_PRODUCTS,
  DEFAULT_PS4_STATIONS,
  DEFAULT_REVENUE_STATS,
  DEFAULT_TIMER_PRESETS,
  DEFAULT_TIMER_SETTINGS,
  GameStation,
  GameStationType,
  Language,
  OrderItem,
  PersistedTimerStore,
  Player,
  PlayerHistoryEntry,
  PlayerHistoryType,
  PoolMode,
  PoolTable,
  PoolTableSize,
  ProductCategory,
  ProductItem,
  RevenueStats,
  StationCategory,
  StationStatus,
  ThemeMode,
  TimerHistoryLog,
  TimerPreset,
  TimerSettings,
} from '../types/timer';

export const STORAGE_KEYS = {
  SETTINGS: 'gbt_settings_v2',
  PRESETS: 'gbt_presets_v2',
  HISTORY: 'gbt_history_v2',
  STATIONS: 'gbt_stations_v2',
  POOL_TABLES: 'gbt_pool_tables_v2',
  PRODUCTS: 'gbt_products_v2',
  REVENUE: 'gbt_revenue_v2',
  PLAYERS: 'gbt_players_v2',
  LEGACY_STATE: 'gbt_test_state_v1',
} as const;

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function toFiniteNumber(val: unknown, fallback: number, min?: number, max?: number): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  let clamped = num;
  if (min !== undefined && clamped < min) clamped = min;
  if (max !== undefined && clamped > max) clamped = max;
  return clamped;
}

function toNonEmptyString(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;
}

export function isThemeMode(val: unknown): val is ThemeMode {
  return val === 'dark' || val === 'light' || val === 'emerald' || val === 'ocean';
}

export function isLanguage(val: unknown): val is Language {
  return val === 'my' || val === 'en';
}

export function isAlarmTone(val: unknown): val is AlarmTone {
  return val === 'classic' || val === 'digital' || val === 'chime';
}

export function isStationStatus(val: unknown): val is StationStatus {
  return val === 'IDLE' || val === 'RUNNING' || val === 'PAUSED' || val === 'COMPLETED';
}

export function isGameStationType(val: unknown): val is GameStationType {
  return val === 'ps4' || val === 'ps5' || val === 'computer';
}

export function isPoolTableSize(val: unknown): val is PoolTableSize {
  return val === 'small' || val === 'large';
}

export function isPoolMode(val: unknown): val is PoolMode {
  return val === 'TIMER' || val === 'GAME';
}

export function isProductCategory(val: unknown): val is ProductCategory {
  return (
    val === 'DRINKS' ||
    val === 'SNACKS' ||
    val === 'BEER' ||
    val === 'LIQUOR' ||
    val === 'CIGARETTE'
  );
}

export function validateOrderItem(raw: unknown): OrderItem | null {
  if (!isRecord(raw)) return null;
  const id = toFiniteNumber(raw.id, 0);
  const name = toNonEmptyString(raw.name, '');
  const price = toFiniteNumber(raw.price, 0, 0);
  const qty = Math.floor(toFiniteNumber(raw.qty, 0, 1));
  if (!id || !name || qty < 1) return null;
  return { id, name, price, qty };
}

export function validateOrderList(raw: unknown): OrderItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(validateOrderItem).filter((item): item is OrderItem => item !== null);
}

export function validateTimerSettings(raw: unknown): TimerSettings {
  if (!isRecord(raw)) return { ...DEFAULT_TIMER_SETTINGS };
  const poolSmallRate = toFiniteNumber(
    raw.poolSmallRate ?? raw.poolRate,
    DEFAULT_TIMER_SETTINGS.poolSmallRate,
    0,
  );
  const poolLargeRate = toFiniteNumber(
    raw.poolLargeRate ?? raw.poolRate,
    DEFAULT_TIMER_SETTINGS.poolLargeRate,
    0,
  );
  return {
    shopName: toNonEmptyString(raw.shopName, DEFAULT_TIMER_SETTINGS.shopName),
    ps4Rate: toFiniteNumber(raw.ps4Rate, DEFAULT_TIMER_SETTINGS.ps4Rate, 0),
    ps5Rate: toFiniteNumber(raw.ps5Rate, DEFAULT_TIMER_SETTINGS.ps5Rate, 0),
    computerRate: toFiniteNumber(raw.computerRate, DEFAULT_TIMER_SETTINGS.computerRate, 0),
    poolRate: toFiniteNumber(raw.poolRate, poolSmallRate, 0),
    poolSmallRate,
    poolLargeRate,
    poolGameRate: toFiniteNumber(raw.poolGameRate, DEFAULT_TIMER_SETTINGS.poolGameRate, 0),
    theme: isThemeMode(raw.theme) ? raw.theme : DEFAULT_TIMER_SETTINGS.theme,
    lang: isLanguage(raw.lang) ? raw.lang : DEFAULT_TIMER_SETTINGS.lang,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_TIMER_SETTINGS.soundEnabled,
    vibrationEnabled:
      typeof raw.vibrationEnabled === 'boolean'
        ? raw.vibrationEnabled
        : DEFAULT_TIMER_SETTINGS.vibrationEnabled,
    uiSoundEnabled:
      typeof raw.uiSoundEnabled === 'boolean'
        ? raw.uiSoundEnabled
        : DEFAULT_TIMER_SETTINGS.uiSoundEnabled,
    uiVibrationEnabled:
      typeof raw.uiVibrationEnabled === 'boolean'
        ? raw.uiVibrationEnabled
        : DEFAULT_TIMER_SETTINGS.uiVibrationEnabled,
    buttonSoundEnabled:
      typeof raw.uiSoundEnabled === 'boolean'
        ? raw.uiSoundEnabled
        : DEFAULT_TIMER_SETTINGS.buttonSoundEnabled,
    buttonVibrationEnabled:
      typeof raw.uiVibrationEnabled === 'boolean'
        ? raw.uiVibrationEnabled
        : DEFAULT_TIMER_SETTINGS.buttonVibrationEnabled,
    alarmTone: isAlarmTone(raw.alarmTone)
      ? raw.alarmTone
      : DEFAULT_TIMER_SETTINGS.alarmTone,
    soundVolume: toFiniteNumber(raw.soundVolume, DEFAULT_TIMER_SETTINGS.soundVolume, 0, 1),
    wakeLockEnabled:
      typeof raw.wakeLockEnabled === 'boolean'
        ? raw.wakeLockEnabled
        : DEFAULT_TIMER_SETTINGS.wakeLockEnabled,
  };
}

export function validateTimerPreset(raw: unknown): TimerPreset | null {
  if (!isRecord(raw)) return null;
  const id = toNonEmptyString(raw.id, '');
  const label = toNonEmptyString(raw.label, '');
  const durationSeconds = Math.floor(toFiniteNumber(raw.durationSeconds, 0, 1));
  if (!id || !label || durationSeconds <= 0) return null;
  const category =
    raw.category === 'ps4' || raw.category === 'pool' || raw.category === 'all'
      ? raw.category
      : 'all';
  return { id, label, durationSeconds, category };
}

export function validateTimerPresets(raw: unknown): TimerPreset[] {
  if (!Array.isArray(raw)) return [...DEFAULT_TIMER_PRESETS];
  const valid = raw.map(validateTimerPreset).filter((p): p is TimerPreset => p !== null);
  return valid.length > 0 ? valid : [...DEFAULT_TIMER_PRESETS];
}

export function validateHistoryLog(raw: unknown): TimerHistoryLog | null {
  if (!isRecord(raw)) return null;
  const id = toNonEmptyString(raw.id, '');
  const stationName = toNonEmptyString(raw.stationName, '');
  if (!id || !stationName) return null;
  const category: StationCategory = raw.category === 'pool' ? 'pool' : 'ps4';
  const subType: GameStationType | PoolTableSize =
    isGameStationType(raw.subType) || isPoolTableSize(raw.subType)
      ? raw.subType
      : category === 'pool'
        ? 'small'
        : 'ps4';

  return {
    id,
    stationId: toFiniteNumber(raw.stationId, 0),
    stationName,
    category,
    subType,
    mode: isPoolMode(raw.mode) ? raw.mode : 'TIMER',
    startTime: typeof raw.startTime === 'string' ? raw.startTime : null,
    startedAt: typeof raw.startedAt === 'number' && Number.isFinite(raw.startedAt) ? raw.startedAt : null,
    endedAt: toFiniteNumber(raw.endedAt, Date.now()),
    elapsedSeconds: Math.floor(toFiniteNumber(raw.elapsedSeconds, 0, 0)),
    gamesPlayed: Math.floor(toFiniteNumber(raw.gamesPlayed, 0, 0)),
    timeCost: toFiniteNumber(raw.timeCost, 0, 0),
    orderCost: toFiniteNumber(raw.orderCost, 0, 0),
    grandTotal: toFiniteNumber(raw.grandTotal, 0, 0),
    orders: validateOrderList(raw.orders),
    printed: Boolean(raw.printed),
  };
}

export function validateHistoryLogs(raw: unknown): TimerHistoryLog[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(validateHistoryLog).filter((h): h is TimerHistoryLog => h !== null);
}

export function inferGameStationType(name: string, rawType: unknown): GameStationType {
  if (isGameStationType(rawType)) return rawType;
  if (/computer/i.test(name)) return 'computer';
  if (/ps5/i.test(name)) return 'ps5';
  return 'ps4';
}

export function inferPoolTableSize(name: string, rawSize: unknown): PoolTableSize {
  if (isPoolTableSize(rawSize)) return rawSize;
  if (/ခုံကြီး|large/i.test(name)) return 'large';
  return 'small';
}

export function computeElapsedFromTimestamps(
  accumulatedMs: number,
  lastStartedAt: number | null,
  status: StationStatus,
  now: number = Date.now(),
  endTime?: number | null,
  targetDurationSeconds?: number | null,
): number {
  if (
    status === 'RUNNING' &&
    typeof endTime === 'number' &&
    Number.isFinite(endTime) &&
    endTime > 0 &&
    typeof targetDurationSeconds === 'number' &&
    Number.isFinite(targetDurationSeconds) &&
    targetDurationSeconds > 0
  ) {
    const remainingMs = endTime - now;
    if (remainingMs <= 0) {
      const overtimeSec = Math.floor(Math.abs(remainingMs) / 1000);
      return targetDurationSeconds + overtimeSec;
    }
    const remainingSec = Math.ceil(remainingMs / 1000);
    return Math.max(0, targetDurationSeconds - remainingSec);
  }
  const runningDeltaMs =
    status === 'RUNNING' && lastStartedAt !== null ? Math.max(0, now - lastStartedAt) : 0;
  return Math.floor(Math.max(0, accumulatedMs + runningDeltaMs) / 1000);
}

export function validateGameStation(raw: unknown): GameStation | null {
  if (!isRecord(raw)) return null;
  const id = toFiniteNumber(raw.id, 0);
  const name = toNonEmptyString(raw.name, '');
  if (!id || !name) return null;

  const now = Date.now();
  const status: StationStatus = isStationStatus(raw.status) ? raw.status : 'IDLE';
  const targetDurationSeconds =
    typeof raw.targetDurationSeconds === 'number' &&
    Number.isFinite(raw.targetDurationSeconds) &&
    raw.targetDurationSeconds > 0
      ? Math.floor(raw.targetDurationSeconds)
      : null;

  const rawEndTime =
    typeof raw.endTime === 'number' && Number.isFinite(raw.endTime) && raw.endTime > 0
      ? raw.endTime
      : null;

  const rawPausedRemaining =
    typeof raw.pausedRemainingSeconds === 'number' &&
    Number.isFinite(raw.pausedRemainingSeconds) &&
    raw.pausedRemainingSeconds >= 0
      ? Math.floor(raw.pausedRemainingSeconds)
      : null;

  const legacyElapsedSec = toFiniteNumber(raw.elapsedSeconds, 0, 0);
  let accumulatedMs =
    typeof raw.accumulatedMs === 'number' && Number.isFinite(raw.accumulatedMs)
      ? Math.max(0, raw.accumulatedMs)
      : legacyElapsedSec * 1000;

  if (
    status === 'PAUSED' &&
    targetDurationSeconds !== null &&
    rawPausedRemaining !== null &&
    raw.accumulatedMs === undefined
  ) {
    accumulatedMs = Math.max(0, (targetDurationSeconds - rawPausedRemaining) * 1000);
  }

  const rawLastStarted = raw.lastStartedAt ?? raw.lastTick;
  const lastStartedAt =
    status === 'RUNNING'
      ? typeof rawLastStarted === 'number' && Number.isFinite(rawLastStarted)
        ? rawLastStarted
        : now
      : null;

  const endTime =
    status === 'RUNNING' && targetDurationSeconds !== null
      ? rawEndTime ??
        (lastStartedAt !== null
          ? lastStartedAt + Math.max(0, targetDurationSeconds * 1000 - accumulatedMs)
          : null)
      : null;

  const elapsedSeconds = computeElapsedFromTimestamps(
    accumulatedMs,
    lastStartedAt,
    status,
    now,
    endTime,
    targetDurationSeconds,
  );

  const pausedRemainingSeconds =
    status === 'PAUSED' && targetDurationSeconds !== null
      ? rawPausedRemaining ?? Math.max(0, targetDurationSeconds - elapsedSeconds)
      : null;

  const reachedWhileAway =
    status === 'RUNNING' &&
    targetDurationSeconds !== null &&
    ((endTime !== null && endTime - now <= 0) || elapsedSeconds >= targetDurationSeconds);

  const prevAlertFired = Boolean(raw.alertFired);
  const prevAlarmRinging = Boolean(raw.alarmRinging);
  const shouldRingOnRestore = reachedWhileAway && (!prevAlertFired || prevAlarmRinging);

  return {
    id,
    kind: 'game',
    name,
    stationType: inferGameStationType(name, raw.stationType),
    status,
    accumulatedMs,
    lastStartedAt,
    elapsedSeconds,
    targetDurationSeconds,
    endTime,
    pausedRemainingSeconds,
    startTime: typeof raw.startTime === 'string' ? raw.startTime : null,
    sessionStartedAt:
      typeof raw.sessionStartedAt === 'number' && Number.isFinite(raw.sessionStartedAt)
        ? raw.sessionStartedAt
        : lastStartedAt,
    alertFired: prevAlertFired || reachedWhileAway,
    alarmRinging: prevAlarmRinging || shouldRingOnRestore,
    assignedPlayerId:
      typeof raw.assignedPlayerId === 'string' && raw.assignedPlayerId.trim().length > 0
        ? raw.assignedPlayerId.trim()
        : undefined,
    sessionAllocatedSeconds:
      typeof raw.sessionAllocatedSeconds === 'number' &&
      Number.isFinite(raw.sessionAllocatedSeconds) &&
      raw.sessionAllocatedSeconds > 0
        ? Math.floor(raw.sessionAllocatedSeconds)
        : undefined,
    orders: validateOrderList(raw.orders),
  };
}

export function validatePoolTable(raw: unknown): PoolTable | null {
  if (!isRecord(raw)) return null;
  const id = toFiniteNumber(raw.id, 0);
  const name = toNonEmptyString(raw.name, '');
  if (!id || !name) return null;

  const now = Date.now();
  const status: StationStatus = isStationStatus(raw.status) ? raw.status : 'IDLE';
  const mode: PoolMode = isPoolMode(raw.mode) ? raw.mode : 'TIMER';
  const targetDurationSeconds =
    typeof raw.targetDurationSeconds === 'number' &&
    Number.isFinite(raw.targetDurationSeconds) &&
    raw.targetDurationSeconds > 0
      ? Math.floor(raw.targetDurationSeconds)
      : null;

  const rawEndTime =
    typeof raw.endTime === 'number' && Number.isFinite(raw.endTime) && raw.endTime > 0
      ? raw.endTime
      : null;

  const rawPausedRemaining =
    typeof raw.pausedRemainingSeconds === 'number' &&
    Number.isFinite(raw.pausedRemainingSeconds) &&
    raw.pausedRemainingSeconds >= 0
      ? Math.floor(raw.pausedRemainingSeconds)
      : null;

  const legacyElapsedSec = toFiniteNumber(raw.elapsedSeconds, 0, 0);
  let accumulatedMs =
    typeof raw.accumulatedMs === 'number' && Number.isFinite(raw.accumulatedMs)
      ? Math.max(0, raw.accumulatedMs)
      : legacyElapsedSec * 1000;

  if (
    status === 'PAUSED' &&
    targetDurationSeconds !== null &&
    rawPausedRemaining !== null &&
    raw.accumulatedMs === undefined
  ) {
    accumulatedMs = Math.max(0, (targetDurationSeconds - rawPausedRemaining) * 1000);
  }

  const rawLastStarted = raw.lastStartedAt ?? raw.lastTick;
  const lastStartedAt =
    status === 'RUNNING'
      ? typeof rawLastStarted === 'number' && Number.isFinite(rawLastStarted)
        ? rawLastStarted
        : now
      : null;

  const endTime =
    status === 'RUNNING' && mode === 'TIMER' && targetDurationSeconds !== null
      ? rawEndTime ??
        (lastStartedAt !== null
          ? lastStartedAt + Math.max(0, targetDurationSeconds * 1000 - accumulatedMs)
          : null)
      : null;

  const elapsedSeconds = computeElapsedFromTimestamps(
    accumulatedMs,
    lastStartedAt,
    status,
    now,
    endTime,
    targetDurationSeconds,
  );

  const pausedRemainingSeconds =
    status === 'PAUSED' && targetDurationSeconds !== null
      ? rawPausedRemaining ?? Math.max(0, targetDurationSeconds - elapsedSeconds)
      : null;

  const reachedWhileAway =
    status === 'RUNNING' &&
    mode === 'TIMER' &&
    targetDurationSeconds !== null &&
    ((endTime !== null && endTime - now <= 0) || elapsedSeconds >= targetDurationSeconds);

  const prevAlertFired = Boolean(raw.alertFired);
  const prevAlarmRinging = Boolean(raw.alarmRinging);
  const shouldRingOnRestore = reachedWhileAway && (!prevAlertFired || prevAlarmRinging);

  return {
    id,
    kind: 'pool',
    name,
    tableSize: inferPoolTableSize(name, raw.tableSize),
    status,
    mode,
    accumulatedMs,
    lastStartedAt,
    elapsedSeconds,
    targetDurationSeconds,
    endTime,
    pausedRemainingSeconds,
    gamesPlayed: Math.floor(toFiniteNumber(raw.gamesPlayed, 0, 0)),
    startTime: typeof raw.startTime === 'string' ? raw.startTime : null,
    sessionStartedAt:
      typeof raw.sessionStartedAt === 'number' && Number.isFinite(raw.sessionStartedAt)
        ? raw.sessionStartedAt
        : lastStartedAt,
    alertFired: prevAlertFired || reachedWhileAway,
    alarmRinging: prevAlarmRinging || shouldRingOnRestore,
    assignedPlayerId:
      typeof raw.assignedPlayerId === 'string' && raw.assignedPlayerId.trim().length > 0
        ? raw.assignedPlayerId.trim()
        : undefined,
    sessionAllocatedSeconds:
      typeof raw.sessionAllocatedSeconds === 'number' &&
      Number.isFinite(raw.sessionAllocatedSeconds) &&
      raw.sessionAllocatedSeconds > 0
        ? Math.floor(raw.sessionAllocatedSeconds)
        : undefined,
    orders: validateOrderList(raw.orders),
  };
}

export function validateProductItem(raw: unknown): ProductItem | null {
  if (!isRecord(raw)) return null;
  const id = toFiniteNumber(raw.id, 0);
  const name = toNonEmptyString(raw.name, '');
  const price = toFiniteNumber(raw.price, 0, 0);
  if (!id || !name) return null;
  const upperCat = typeof raw.category === 'string' ? raw.category.toUpperCase() : 'SNACKS';
  const category: ProductCategory = isProductCategory(upperCat) ? upperCat : 'SNACKS';
  return { id, name, price, category };
}

export function validateRevenueStats(raw: unknown): RevenueStats {
  if (!isRecord(raw)) return { ...DEFAULT_REVENUE_STATS };
  const gameRevenueToday = toFiniteNumber(raw.gameRevenueToday, 0, 0);
  const posRevenueToday = toFiniteNumber(raw.posRevenueToday, 0, 0);
  const totalRevenueToday = toFiniteNumber(
    raw.totalRevenueToday,
    gameRevenueToday + posRevenueToday,
    0,
  );

  const weeklyRaw = Array.isArray(raw.weeklyData) ? raw.weeklyData : [];
  const weeklyData: [number, number, number, number, number, number, number] = [
    toFiniteNumber(weeklyRaw[0], 0, 0),
    toFiniteNumber(weeklyRaw[1], 0, 0),
    toFiniteNumber(weeklyRaw[2], 0, 0),
    toFiniteNumber(weeklyRaw[3], 0, 0),
    toFiniteNumber(weeklyRaw[4], 0, 0),
    toFiniteNumber(weeklyRaw[5], 0, 0),
    toFiniteNumber(weeklyRaw[6], 0, 0),
  ];

  const hourlyRaw = Array.isArray(raw.hourlyData)
    ? raw.hourlyData
    : DEFAULT_REVENUE_STATS.hourlyData;
  const hourlyData: [number, number, number, number, number, number, number, number] = [
    toFiniteNumber(hourlyRaw[0], DEFAULT_REVENUE_STATS.hourlyData[0], 0),
    toFiniteNumber(hourlyRaw[1], DEFAULT_REVENUE_STATS.hourlyData[1], 0),
    toFiniteNumber(hourlyRaw[2], DEFAULT_REVENUE_STATS.hourlyData[2], 0),
    toFiniteNumber(hourlyRaw[3], DEFAULT_REVENUE_STATS.hourlyData[3], 0),
    toFiniteNumber(hourlyRaw[4], DEFAULT_REVENUE_STATS.hourlyData[4], 0),
    toFiniteNumber(hourlyRaw[5], DEFAULT_REVENUE_STATS.hourlyData[5], 0),
    toFiniteNumber(hourlyRaw[6], DEFAULT_REVENUE_STATS.hourlyData[6], 0),
    toFiniteNumber(hourlyRaw[7], DEFAULT_REVENUE_STATS.hourlyData[7], 0),
  ];

  return {
    totalRevenueToday,
    gameRevenueToday,
    posRevenueToday,
    weeklyData,
    hourlyData,
  };
}

function safeParseJson(key: string): unknown {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`Failed to save ${key} to localStorage:`, err);
  }
}

export function isPlayerHistoryType(val: unknown): val is PlayerHistoryType {
  return (
    val === 'add' ||
    val === 'deduct' ||
    val === 'set' ||
    val === 'session_start' ||
    val === 'session_refund'
  );
}

export function validatePlayerHistoryEntry(raw: unknown): PlayerHistoryEntry | null {
  if (!isRecord(raw)) return null;
  const id = toNonEmptyString(raw.id, '');
  if (!id || !isPlayerHistoryType(raw.type)) return null;
  const timestamp = toFiniteNumber(raw.timestamp, Date.now());
  const deltaSeconds = Math.floor(toFiniteNumber(raw.deltaSeconds, 0));
  const balanceAfterSeconds = Math.max(0, Math.floor(toFiniteNumber(raw.balanceAfterSeconds, 0, 0)));
  const stationName =
    typeof raw.stationName === 'string' && raw.stationName.trim().length > 0
      ? raw.stationName.trim()
      : undefined;
  const note =
    typeof raw.note === 'string' && raw.note.trim().length > 0 ? raw.note.trim() : undefined;

  return {
    id,
    timestamp,
    type: raw.type,
    deltaSeconds,
    balanceAfterSeconds,
    stationName,
    note,
  };
}

export function validatePlayer(raw: unknown): Player | null {
  if (!isRecord(raw)) return null;
  const id = toNonEmptyString(raw.id, '');
  const name = toNonEmptyString(raw.name, '');
  if (!id || !name) return null;
  const phone =
    typeof raw.phone === 'string' && raw.phone.trim().length > 0 ? raw.phone.trim() : undefined;
  const note =
    typeof raw.note === 'string' && raw.note.trim().length > 0 ? raw.note.trim() : undefined;
  const balanceSeconds = Math.max(0, Math.floor(toFiniteNumber(raw.balanceSeconds, 0, 0)));
  const createdAt = toFiniteNumber(raw.createdAt, Date.now());
  const updatedAt = toFiniteNumber(raw.updatedAt, createdAt);
  const history = Array.isArray(raw.history)
    ? raw.history
        .map(validatePlayerHistoryEntry)
        .filter((entry): entry is PlayerHistoryEntry => entry !== null)
    : [];

  return {
    id,
    name,
    phone,
    note,
    balanceSeconds,
    createdAt,
    updatedAt,
    history,
  };
}

export function validatePlayers(raw: unknown): Player[] {
  if (!Array.isArray(raw)) return [];
  return raw.map(validatePlayer).filter((p): p is Player => p !== null);
}

export function loadPlayersFromStorage(): Player[] {
  const raw = safeParseJson(STORAGE_KEYS.PLAYERS);
  return validatePlayers(raw);
}

export function savePlayersToStorage(players: Player[]): void {
  safeWriteJson(STORAGE_KEYS.PLAYERS, validatePlayers(players));
}

export function loadPersistedTimerStore(): PersistedTimerStore {
  const legacyRaw = safeParseJson(STORAGE_KEYS.LEGACY_STATE);
  const legacyObj = isRecord(legacyRaw) ? legacyRaw : null;
  const legacyAppState =
    legacyObj && isRecord(legacyObj.appState) ? legacyObj.appState : null;

  const rawSettings = safeParseJson(STORAGE_KEYS.SETTINGS) ?? legacyAppState;
  const settings = validateTimerSettings(rawSettings);

  const rawPresets = safeParseJson(STORAGE_KEYS.PRESETS);
  const presets = validateTimerPresets(rawPresets);

  const rawHistory = safeParseJson(STORAGE_KEYS.HISTORY);
  const history = validateHistoryLogs(rawHistory);

  const rawStations =
    safeParseJson(STORAGE_KEYS.STATIONS) ??
    (legacyAppState ? legacyAppState.ps4Stations : null);
  const ps4Stations = Array.isArray(rawStations)
    ? rawStations.map(validateGameStation).filter((s): s is GameStation => s !== null)
    : [...DEFAULT_PS4_STATIONS];

  const rawPoolTables =
    safeParseJson(STORAGE_KEYS.POOL_TABLES) ??
    (legacyAppState ? legacyAppState.poolTables : null);
  const poolTables = Array.isArray(rawPoolTables)
    ? rawPoolTables.map(validatePoolTable).filter((t): t is PoolTable => t !== null)
    : [...DEFAULT_POOL_TABLES];

  const rawProducts =
    safeParseJson(STORAGE_KEYS.PRODUCTS) ??
    (legacyAppState ? legacyAppState.products : null);
  const products = Array.isArray(rawProducts)
    ? rawProducts.map(validateProductItem).filter((p): p is ProductItem => p !== null)
    : [...DEFAULT_PRODUCTS];

  const rawRevenue = safeParseJson(STORAGE_KEYS.REVENUE) ?? legacyObj;
  const revenue = validateRevenueStats(rawRevenue);

  const players = loadPlayersFromStorage();

  return {
    version: 2,
    settings,
    presets,
    history,
    ps4Stations,
    poolTables,
    products,
    revenue,
    players,
  };
}

export function saveSettingsToStorage(settings: TimerSettings): void {
  safeWriteJson(STORAGE_KEYS.SETTINGS, validateTimerSettings(settings));
}

export function savePresetsToStorage(presets: TimerPreset[]): void {
  safeWriteJson(STORAGE_KEYS.PRESETS, validateTimerPresets(presets));
}

export function saveHistoryToStorage(history: TimerHistoryLog[]): void {
  safeWriteJson(STORAGE_KEYS.HISTORY, validateHistoryLogs(history));
}

export function saveStationsToStorage(stations: GameStation[]): void {
  safeWriteJson(STORAGE_KEYS.STATIONS, stations);
}

export function savePoolTablesToStorage(tables: PoolTable[]): void {
  safeWriteJson(STORAGE_KEYS.POOL_TABLES, tables);
}

export function saveProductsToStorage(products: ProductItem[]): void {
  safeWriteJson(STORAGE_KEYS.PRODUCTS, products);
}

export function saveRevenueToStorage(revenue: RevenueStats): void {
  safeWriteJson(STORAGE_KEYS.REVENUE, validateRevenueStats(revenue));
}

export function exportBackupData(overrides?: Partial<PersistedTimerStore>): BackupDataPayload {
  const store = loadPersistedTimerStore();
  const payload: BackupDataPayload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    settings: overrides?.settings ?? store.settings,
    presets: overrides?.presets ?? store.presets,
    history: overrides?.history ?? store.history,
    ps4Stations: overrides?.ps4Stations ?? store.ps4Stations,
    poolTables: overrides?.poolTables ?? store.poolTables,
    products: overrides?.products ?? store.products,
    revenue: overrides?.revenue ?? store.revenue,
    players: overrides?.players ?? store.players,
  };

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `gb-timer-backup-${dateStr}.json`;
    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return payload;
}

export interface ImportBackupOptions {
  mode?: 'replace' | 'merge';
  skipConfirm?: boolean;
  confirmMessage?: string;
}

export interface ImportBackupResult {
  ok: boolean;
  cancelled?: boolean;
  error?: string;
  data?: PersistedTimerStore;
}

export async function importBackupData(
  file: File,
  options: ImportBackupOptions = {},
): Promise<ImportBackupResult> {
  if (!file) {
    return { ok: false, error: 'No backup file selected.' };
  }

  let text = '';
  try {
    text = await file.text();
  } catch {
    return { ok: false, error: 'Failed to read the selected file.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Invalid backup file format.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Invalid backup file structure.' };
  }

  const hasValidSection =
    'players' in parsed ||
    'history' in parsed ||
    'settings' in parsed ||
    'presets' in parsed ||
    'ps4Stations' in parsed ||
    'poolTables' in parsed ||
    'products' in parsed;

  if (!hasValidSection) {
    return {
      ok: false,
      error: 'Unrecognized backup file: missing players, history, settings, or presets data.',
    };
  }

  if ('players' in parsed && parsed.players !== undefined && !Array.isArray(parsed.players)) {
    return { ok: false, error: 'Invalid backup structure: "players" must be an array.' };
  }
  if ('history' in parsed && parsed.history !== undefined && !Array.isArray(parsed.history)) {
    return { ok: false, error: 'Invalid backup structure: "history" must be an array.' };
  }
  if ('presets' in parsed && parsed.presets !== undefined && !Array.isArray(parsed.presets)) {
    return { ok: false, error: 'Invalid backup structure: "presets" must be an array.' };
  }
  if ('settings' in parsed && parsed.settings !== undefined && !isRecord(parsed.settings)) {
    return { ok: false, error: 'Invalid backup structure: "settings" must be an object.' };
  }

  const currentStore = loadPersistedTimerStore();
  const mode = options.mode ?? 'replace';

  const importedPlayers = 'players' in parsed ? validatePlayers(parsed.players) : currentStore.players;
  const importedHistory = 'history' in parsed ? validateHistoryLogs(parsed.history) : currentStore.history;
  const importedSettings =
    'settings' in parsed ? validateTimerSettings(parsed.settings) : currentStore.settings;
  const importedPresets =
    'presets' in parsed ? validateTimerPresets(parsed.presets) : currentStore.presets;

  const importedPs4 =
    'ps4Stations' in parsed && Array.isArray(parsed.ps4Stations)
      ? parsed.ps4Stations.map(validateGameStation).filter((s): s is GameStation => s !== null)
      : currentStore.ps4Stations;

  const importedPool =
    'poolTables' in parsed && Array.isArray(parsed.poolTables)
      ? parsed.poolTables.map(validatePoolTable).filter((t): t is PoolTable => t !== null)
      : currentStore.poolTables;

  const importedProducts =
    'products' in parsed && Array.isArray(parsed.products)
      ? parsed.products.map(validateProductItem).filter((p): p is ProductItem => p !== null)
      : currentStore.products;

  const importedRevenue =
    'revenue' in parsed ? validateRevenueStats(parsed.revenue) : currentStore.revenue;

  if (!options.skipConfirm && typeof window !== 'undefined' && typeof window.confirm === 'function') {
    const promptMsg =
      options.confirmMessage ??
      `Restore backup from "${file.name}"?\n\n• Players: ${importedPlayers.length}\n• History Logs: ${importedHistory.length}\n• Presets: ${importedPresets.length}\n\nThis will ${
        mode === 'merge' ? 'merge with' : 'replace'
      } your current data.`;
    const confirmed = window.confirm(promptMsg);
    if (!confirmed) {
      return { ok: false, cancelled: true };
    }
  }

  let nextPlayers = importedPlayers;
  let nextHistory = importedHistory;
  let nextPresets = importedPresets;
  let nextProducts = importedProducts;

  if (mode === 'merge') {
    const playerMap = new Map<string, Player>();
    currentStore.players.forEach((p) => playerMap.set(p.id, p));
    importedPlayers.forEach((p) => playerMap.set(p.id, p));
    nextPlayers = Array.from(playerMap.values());

    const historyMap = new Map<string, TimerHistoryLog>();
    currentStore.history.forEach((h) => historyMap.set(h.id, h));
    importedHistory.forEach((h) => historyMap.set(h.id, h));
    nextHistory = Array.from(historyMap.values()).sort((a, b) => b.endedAt - a.endedAt);

    const presetMap = new Map<string, TimerPreset>();
    currentStore.presets.forEach((pr) => presetMap.set(pr.id, pr));
    importedPresets.forEach((pr) => presetMap.set(pr.id, pr));
    nextPresets = Array.from(presetMap.values());

    const productMap = new Map<number, ProductItem>();
    currentStore.products.forEach((pr) => productMap.set(pr.id, pr));
    importedProducts.forEach((pr) => productMap.set(pr.id, pr));
    nextProducts = Array.from(productMap.values());
  }

  const nextStore: PersistedTimerStore = {
    version: 2,
    settings: importedSettings,
    presets: nextPresets.length > 0 ? nextPresets : currentStore.presets,
    history: nextHistory,
    ps4Stations: importedPs4.length > 0 ? importedPs4 : currentStore.ps4Stations,
    poolTables: importedPool.length > 0 ? importedPool : currentStore.poolTables,
    products: nextProducts.length > 0 ? nextProducts : currentStore.products,
    revenue: importedRevenue,
    players: nextPlayers,
  };

  saveSettingsToStorage(nextStore.settings);
  savePresetsToStorage(nextStore.presets);
  saveHistoryToStorage(nextStore.history);
  saveStationsToStorage(nextStore.ps4Stations);
  savePoolTablesToStorage(nextStore.poolTables);
  saveProductsToStorage(nextStore.products);
  saveRevenueToStorage(nextStore.revenue);
  savePlayersToStorage(nextStore.players);

  return { ok: true, data: nextStore };
}

export function formatDurationHMS(totalSeconds: number): string {
  const safeSec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safeSec / 3600);
  const m = Math.floor((safeSec % 3600) / 60);
  const s = safeSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
