import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnyStation,
  GameStation,
  GameStationType,
  PersistedTimerStore,
  PoolTable,
  PoolTableSize,
  ProductCategory,
  ProductItem,
  RevenueStats,
  StationCategory,
  TimerHistoryLog,
  TimerPreset,
  TimerSettings,
} from '../types/timer';
import {
  computeElapsedFromTimestamps,
  inferPoolTableSize,
  loadPersistedTimerStore,
  saveHistoryToStorage,
  savePoolTablesToStorage,
  savePresetsToStorage,
  saveProductsToStorage,
  saveRevenueToStorage,
  saveSettingsToStorage,
  saveStationsToStorage,
} from '../utils/storage';

export interface StationCostBreakdown {
  hourlyRate: number;
  elapsedSeconds: number;
  remainingSeconds: number | null;
  isOverTarget: boolean;
  timeCost: number;
  orderCost: number;
  grandTotal: number;
  ordersCount: number;
  isPrepaidPlayer: boolean;
}

export interface PlayerSessionStartCallbackResult {
  ok: boolean;
  error?: string;
}

export interface UseTimerOptions {
  onTargetReached?: (station: AnyStation) => void;
  onPlayerSessionStart?: (
    playerId: string,
    allocatedSeconds: number,
    stationName: string,
  ) => PlayerSessionStartCallbackResult;
  onPlayerSessionRefund?: (
    playerId: string,
    refundSeconds: number,
    stationName: string,
  ) => void;
}

export function useTimer(options: UseTimerOptions = {}) {
  const { onTargetReached, onPlayerSessionStart, onPlayerSessionRefund } = options;
  const onTargetReachedRef = useRef(onTargetReached);
  onTargetReachedRef.current = onTargetReached;
  const onPlayerSessionStartRef = useRef(onPlayerSessionStart);
  onPlayerSessionStartRef.current = onPlayerSessionStart;
  const onPlayerSessionRefundRef = useRef(onPlayerSessionRefund);
  onPlayerSessionRefundRef.current = onPlayerSessionRefund;

  const initialStore = useMemo(() => loadPersistedTimerStore(), []);

  const [settings, setSettingsState] = useState<TimerSettings>(initialStore.settings);
  const [presets, setPresetsState] = useState<TimerPreset[]>(initialStore.presets);
  const [history, setHistoryState] = useState<TimerHistoryLog[]>(initialStore.history);
  const [ps4Stations, setPs4Stations] = useState<GameStation[]>(initialStore.ps4Stations);
  const [poolTables, setPoolTables] = useState<PoolTable[]>(initialStore.poolTables);
  const [products, setProducts] = useState<ProductItem[]>(initialStore.products);
  const [revenue, setRevenue] = useState<RevenueStats>(initialStore.revenue);

  // Apply theme attribute to document root
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', settings.theme);
    }
  }, [settings.theme]);

  // Persist slices to localStorage safely
  useEffect(() => {
    saveSettingsToStorage(settings);
  }, [settings]);

  useEffect(() => {
    savePresetsToStorage(presets);
  }, [presets]);

  useEffect(() => {
    saveHistoryToStorage(history);
  }, [history]);

  useEffect(() => {
    saveStationsToStorage(ps4Stations);
  }, [ps4Stations]);

  useEffect(() => {
    savePoolTablesToStorage(poolTables);
  }, [poolTables]);

  useEffect(() => {
    saveProductsToStorage(products);
  }, [products]);

  useEffect(() => {
    saveRevenueToStorage(revenue);
  }, [revenue]);

  const hasRunningTimers = useMemo(
    () =>
      ps4Stations.some((s) => s.status === 'RUNNING') ||
      poolTables.some((t) => t.status === 'RUNNING'),
    [ps4Stations, poolTables],
  );

  // Stations whose Time's Up alarm is actively ringing and unacknowledged
  const ringingStations = useMemo<AnyStation[]>(
    () => [
      ...ps4Stations.filter((s) => Boolean(s.alarmRinging)),
      ...poolTables.filter((t) => Boolean(t.alarmRinging)),
    ],
    [ps4Stations, poolTables],
  );

  // Pure Date.now() timestamp synchronization so background tabs / locked screens never drift
  const syncWithNow = useCallback((now: number = Date.now()) => {
    const newlyCompleted: AnyStation[] = [];

    setPs4Stations((prev) => {
      let changed = false;
      const next = prev.map((station) => {
        if (station.status !== 'RUNNING') return station;
        const elapsedSeconds = computeElapsedFromTimestamps(
          station.accumulatedMs,
          station.lastStartedAt,
          station.status,
          now,
        );
        const reachedTarget =
          station.targetDurationSeconds !== null &&
          station.targetDurationSeconds > 0 &&
          elapsedSeconds >= station.targetDurationSeconds;

        const shouldFireAlert = reachedTarget && !station.alertFired;
        if (elapsedSeconds === station.elapsedSeconds && !shouldFireAlert) {
          return station;
        }
        changed = true;
        const updated: GameStation = {
          ...station,
          elapsedSeconds,
          alertFired: station.alertFired || shouldFireAlert,
          alarmRinging: station.alarmRinging || shouldFireAlert,
        };
        if (shouldFireAlert) {
          newlyCompleted.push(updated);
        }
        return updated;
      });
      return changed ? next : prev;
    });

    setPoolTables((prev) => {
      let changed = false;
      const next = prev.map((table) => {
        if (table.status !== 'RUNNING' || table.mode !== 'TIMER') return table;
        const elapsedSeconds = computeElapsedFromTimestamps(
          table.accumulatedMs,
          table.lastStartedAt,
          table.status,
          now,
        );
        const reachedTarget =
          table.targetDurationSeconds !== null &&
          table.targetDurationSeconds > 0 &&
          elapsedSeconds >= table.targetDurationSeconds;

        const shouldFireAlert = reachedTarget && !table.alertFired;
        if (elapsedSeconds === table.elapsedSeconds && !shouldFireAlert) {
          return table;
        }
        changed = true;
        const updated: PoolTable = {
          ...table,
          elapsedSeconds,
          alertFired: table.alertFired || shouldFireAlert,
          alarmRinging: table.alarmRinging || shouldFireAlert,
        };
        if (shouldFireAlert) {
          newlyCompleted.push(updated);
        }
        return updated;
      });
      return changed ? next : prev;
    });

    if (newlyCompleted.length > 0 && onTargetReachedRef.current) {
      newlyCompleted.forEach((st) => onTargetReachedRef.current?.(st));
    }
  }, []);

  // Tick every 250ms while any timer is running, using Date.now() delta
  useEffect(() => {
    if (!hasRunningTimers) return;
    syncWithNow(Date.now());
    const intervalId = window.setInterval(() => {
      syncWithNow(Date.now());
    }, 250);
    return () => window.clearInterval(intervalId);
  }, [hasRunningTimers, syncWithNow]);

  // Immediately resync from Date.now() when browser tab becomes visible or window regains focus
  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        syncWithNow(Date.now());
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [syncWithNow]);

  const calculateStationCosts = useCallback(
    (station: AnyStation): StationCostBreakdown => {
      const orderCost = station.orders.reduce((sum, o) => sum + o.price * o.qty, 0);
      const ordersCount = station.orders.reduce((sum, o) => sum + o.qty, 0);

      let hourlyRate = settings.ps4Rate;
      let timeCost = 0;

      const isPrepaidPlayer = Boolean(
        station.assignedPlayerId &&
          station.sessionAllocatedSeconds &&
          station.sessionAllocatedSeconds > 0,
      );

      if (station.kind === 'game') {
        hourlyRate =
          station.stationType === 'computer'
            ? settings.computerRate
            : station.stationType === 'ps5'
              ? settings.ps5Rate
              : settings.ps4Rate;
        const billableSeconds = isPrepaidPlayer
          ? Math.max(0, station.elapsedSeconds - (station.sessionAllocatedSeconds ?? 0))
          : station.elapsedSeconds;
        timeCost = Math.ceil((billableSeconds / 3600) * hourlyRate);
      } else {
        hourlyRate =
          station.tableSize === 'large' ? settings.poolLargeRate : settings.poolSmallRate;
        const billableSeconds = isPrepaidPlayer
          ? Math.max(0, station.elapsedSeconds - (station.sessionAllocatedSeconds ?? 0))
          : station.elapsedSeconds;
        timeCost =
          station.mode === 'TIMER'
            ? Math.ceil((billableSeconds / 3600) * hourlyRate)
            : station.gamesPlayed * settings.poolGameRate;
      }

      const remainingSeconds =
        station.targetDurationSeconds !== null && station.targetDurationSeconds > 0
          ? Math.max(0, station.targetDurationSeconds - station.elapsedSeconds)
          : null;
      const isOverTarget =
        station.targetDurationSeconds !== null &&
        station.targetDurationSeconds > 0 &&
        station.elapsedSeconds >= station.targetDurationSeconds;

      return {
        hourlyRate,
        elapsedSeconds: station.elapsedSeconds,
        remainingSeconds,
        isOverTarget,
        timeCost,
        orderCost,
        grandTotal: timeCost + orderCost,
        ordersCount,
        isPrepaidPlayer,
      };
    },
    [settings],
  );

  const toggleStationTimer = useCallback((category: StationCategory, id: number) => {
    const now = Date.now();
    const formattedStart = new Date(now).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (category === 'ps4') {
      setPs4Stations((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (item.status === 'RUNNING') {
            const addedMs = item.lastStartedAt ? Math.max(0, now - item.lastStartedAt) : 0;
            const accumulatedMs = item.accumulatedMs + addedMs;
            return {
              ...item,
              status: 'PAUSED',
              accumulatedMs,
              lastStartedAt: null,
              elapsedSeconds: Math.floor(accumulatedMs / 1000),
              alarmRinging: false,
            };
          }
          return {
            ...item,
            status: 'RUNNING',
            lastStartedAt: now,
            startTime: item.startTime ?? formattedStart,
            sessionStartedAt: item.sessionStartedAt ?? now,
            alarmRinging: false,
          };
        }),
      );
    } else {
      setPoolTables((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (item.status === 'RUNNING') {
            const addedMs = item.lastStartedAt ? Math.max(0, now - item.lastStartedAt) : 0;
            const accumulatedMs = item.accumulatedMs + addedMs;
            return {
              ...item,
              status: 'PAUSED',
              accumulatedMs,
              lastStartedAt: null,
              elapsedSeconds: Math.floor(accumulatedMs / 1000),
              alarmRinging: false,
            };
          }
          return {
            ...item,
            status: 'RUNNING',
            lastStartedAt: now,
            startTime: item.startTime ?? formattedStart,
            sessionStartedAt: item.sessionStartedAt ?? now,
            alarmRinging: false,
          };
        }),
      );
    }
  }, []);

  const stopStationAlarm = useCallback((category: StationCategory, id: number) => {
    if (category === 'ps4') {
      setPs4Stations((prev) =>
        prev.map((item) => (item.id === id ? { ...item, alarmRinging: false } : item)),
      );
    } else {
      setPoolTables((prev) =>
        prev.map((item) => (item.id === id ? { ...item, alarmRinging: false } : item)),
      );
    }
  }, []);

  const stopAllAlarms = useCallback(() => {
    setPs4Stations((prev) =>
      prev.some((s) => s.alarmRinging)
        ? prev.map((s) => (s.alarmRinging ? { ...s, alarmRinging: false } : s))
        : prev,
    );
    setPoolTables((prev) =>
      prev.some((t) => t.alarmRinging)
        ? prev.map((t) => (t.alarmRinging ? { ...t, alarmRinging: false } : t))
        : prev,
    );
  }, []);

  const snoozeStationAlarm = useCallback(
    (category: StationCategory, id: number, extraSeconds = 300) => {
      const addSec = Math.max(60, Math.floor(extraSeconds));
      if (category === 'ps4') {
        setPs4Stations((prev) =>
          prev.map((item) => {
            if (item.id !== id) return item;
            const baseSeconds = Math.max(item.targetDurationSeconds ?? 0, item.elapsedSeconds);
            return {
              ...item,
              targetDurationSeconds: baseSeconds + addSec,
              alertFired: false,
              alarmRinging: false,
            };
          }),
        );
      } else {
        setPoolTables((prev) =>
          prev.map((item) => {
            if (item.id !== id) return item;
            const baseSeconds = Math.max(item.targetDurationSeconds ?? 0, item.elapsedSeconds);
            return {
              ...item,
              targetDurationSeconds: baseSeconds + addSec,
              alertFired: false,
              alarmRinging: false,
            };
          }),
        );
      }
    },
    [],
  );

  const startPlayerSessionOnStation = useCallback(
    (
      category: StationCategory,
      stationId: number,
      playerId: string,
      sessionDurationSeconds: number,
    ): { ok: boolean; error?: string; refundSeconds?: number } => {
      const list: AnyStation[] = category === 'ps4' ? ps4Stations : poolTables;
      const target = list.find((s) => s.id === stationId);
      if (!target) {
        return { ok: false, error: 'Station not found.' };
      }

      const durationSec = Math.floor(sessionDurationSeconds);
      if (!Number.isFinite(durationSec) || durationSec <= 0) {
        return { ok: false, error: 'Please select a valid session duration greater than 0.' };
      }

      if (onPlayerSessionStartRef.current) {
        const res = onPlayerSessionStartRef.current(playerId, durationSec, target.name);
        if (!res.ok) {
          return { ok: false, error: res.error ?? 'Could not deduct player time balance.' };
        }
      }

      const now = Date.now();
      const formattedStart = new Date(now).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      if (category === 'ps4') {
        setPs4Stations((prev) =>
          prev.map((item) =>
            item.id === stationId
              ? {
                  ...item,
                  status: 'RUNNING',
                  accumulatedMs: 0,
                  lastStartedAt: now,
                  elapsedSeconds: 0,
                  targetDurationSeconds: durationSec,
                  startTime: formattedStart,
                  sessionStartedAt: now,
                  alertFired: false,
                  alarmRinging: false,
                  assignedPlayerId: playerId,
                  sessionAllocatedSeconds: durationSec,
                }
              : item,
          ),
        );
      } else {
        setPoolTables((prev) =>
          prev.map((item) =>
            item.id === stationId
              ? {
                  ...item,
                  mode: 'TIMER',
                  status: 'RUNNING',
                  accumulatedMs: 0,
                  lastStartedAt: now,
                  elapsedSeconds: 0,
                  targetDurationSeconds: durationSec,
                  gamesPlayed: 0,
                  startTime: formattedStart,
                  sessionStartedAt: now,
                  alertFired: false,
                  alarmRinging: false,
                  assignedPlayerId: playerId,
                  sessionAllocatedSeconds: durationSec,
                }
              : item,
          ),
        );
      }

      return { ok: true };
    },
    [ps4Stations, poolTables],
  );

  const refundUnusedPlayerTimeForStation = useCallback(
    (target: AnyStation, now: number): number => {
      if (
        !target.assignedPlayerId ||
        !target.sessionAllocatedSeconds ||
        target.sessionAllocatedSeconds <= 0
      ) {
        return 0;
      }
      const finalElapsedSeconds =
        target.kind === 'pool' && target.mode === 'GAME'
          ? target.elapsedSeconds
          : computeElapsedFromTimestamps(
              target.accumulatedMs,
              target.lastStartedAt,
              target.status,
              now,
            );
      const allocated = target.sessionAllocatedSeconds;
      const unusedRemaining = Math.max(0, allocated - finalElapsedSeconds);
      if (unusedRemaining > 0 && onPlayerSessionRefundRef.current) {
        onPlayerSessionRefundRef.current(
          target.assignedPlayerId,
          unusedRemaining,
          target.name,
        );
      }
      return unusedRemaining;
    },
    [],
  );

  const resetStationTimer = useCallback(
    (category: StationCategory, id: number): { refundSeconds: number } => {
      const now = Date.now();
      const target: AnyStation | undefined =
        category === 'ps4'
          ? ps4Stations.find((s) => s.id === id)
          : poolTables.find((t) => t.id === id);

      const refundSeconds = target ? refundUnusedPlayerTimeForStation(target, now) : 0;

      if (category === 'ps4') {
        setPs4Stations((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'IDLE',
                  accumulatedMs: 0,
                  lastStartedAt: null,
                  elapsedSeconds: 0,
                  startTime: null,
                  sessionStartedAt: null,
                  alertFired: false,
                  alarmRinging: false,
                  assignedPlayerId: undefined,
                  sessionAllocatedSeconds: undefined,
                }
              : item,
          ),
        );
      } else {
        setPoolTables((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'IDLE',
                  accumulatedMs: 0,
                  lastStartedAt: null,
                  elapsedSeconds: 0,
                  gamesPlayed: 0,
                  startTime: null,
                  sessionStartedAt: null,
                  alertFired: false,
                  alarmRinging: false,
                  assignedPlayerId: undefined,
                  sessionAllocatedSeconds: undefined,
                }
              : item,
          ),
        );
      }
      return { refundSeconds };
    },
    [ps4Stations, poolTables, refundUnusedPlayerTimeForStation],
  );

  const removeOrderFromStation = useCallback(
    (category: StationCategory, stationId: number, productId: number) => {
      const updateOrders = <T extends AnyStation>(item: T): T => {
        if (item.id !== stationId) return item;
        const updatedOrders = item.orders
          .map((o) => (o.id === productId ? { ...o, qty: o.qty - 1 } : o))
          .filter((o) => o.qty > 0);
        return { ...item, orders: updatedOrders };
      };

      if (category === 'ps4') {
        setPs4Stations((prev) => prev.map(updateOrders));
      } else {
        setPoolTables((prev) => prev.map(updateOrders));
      }
    },
    [],
  );

  const setStationPreset = useCallback(
    (category: StationCategory, id: number, durationSeconds: number | null) => {
      const normalized =
        durationSeconds !== null && durationSeconds > 0 ? Math.floor(durationSeconds) : null;
      if (category === 'ps4') {
        setPs4Stations((prev) =>
          prev.map((s) =>
            s.id === id
              ? {
                  ...s,
                  targetDurationSeconds: normalized,
                  alertFired:
                    normalized !== null ? s.elapsedSeconds >= normalized : false,
                  alarmRinging: false,
                }
              : s,
          ),
        );
      } else {
        setPoolTables((prev) =>
          prev.map((t) =>
            t.id === id
              ? {
                  ...t,
                  targetDurationSeconds: normalized,
                  alertFired:
                    normalized !== null ? t.elapsedSeconds >= normalized : false,
                  alarmRinging: false,
                }
              : t,
          ),
        );
      }
    },
    [],
  );

  const togglePoolMode = useCallback((id: number) => {
    setPoolTables((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              mode: item.mode === 'TIMER' ? 'GAME' : 'TIMER',
              status: 'IDLE',
              accumulatedMs: 0,
              lastStartedAt: null,
              elapsedSeconds: 0,
              gamesPlayed: 0,
              startTime: null,
              sessionStartedAt: null,
              alertFired: false,
              alarmRinging: false,
            }
          : item,
      ),
    );
  }, []);

  const addPoolGame = useCallback((id: number) => {
    const now = Date.now();
    const formattedStart = new Date(now).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    setPoolTables((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              gamesPlayed: item.gamesPlayed + 1,
              startTime: item.startTime ?? formattedStart,
              sessionStartedAt: item.sessionStartedAt ?? now,
            }
          : item,
      ),
    );
  }, []);

  const orderProductToStation = useCallback(
    (category: StationCategory, stationId: number, productId: number) => {
      const prod = products.find((p) => p.id === productId);
      if (!prod) return;

      const updateOrders = <T extends AnyStation>(item: T): T => {
        if (item.id !== stationId) return item;
        const existing = item.orders.find((o) => o.id === productId);
        const updatedOrders = existing
          ? item.orders.map((o) => (o.id === productId ? { ...o, qty: o.qty + 1 } : o))
          : [...item.orders, { id: prod.id, name: prod.name, price: prod.price, qty: 1 }];
        return { ...item, orders: updatedOrders };
      };

      if (category === 'ps4') {
        setPs4Stations((prev) => prev.map(updateOrders));
      } else {
        setPoolTables((prev) => prev.map(updateOrders));
      }
    },
    [products],
  );

  const confirmCheckout = useCallback(
    (category: StationCategory, stationId: number, printed = false): TimerHistoryLog | null => {
      const now = Date.now();
      const target: AnyStation | undefined =
        category === 'ps4'
          ? ps4Stations.find((s) => s.id === stationId)
          : poolTables.find((t) => t.id === stationId);

      if (!target) return null;

      // Sync exact elapsedSeconds up to checkout moment
      const finalElapsedSeconds =
        target.kind === 'pool' && target.mode === 'GAME'
          ? target.elapsedSeconds
          : computeElapsedFromTimestamps(
              target.accumulatedMs,
              target.lastStartedAt,
              target.status,
              now,
            );

      // If assigned to a regular player and stopped/finished early, auto-refund unused remaining seconds
      refundUnusedPlayerTimeForStation(target, now);

      const syncedTarget: AnyStation = {
        ...target,
        elapsedSeconds: finalElapsedSeconds,
      };
      const costs = calculateStationCosts(syncedTarget);

      const historyEntry: TimerHistoryLog = {
        id: `log-${now}-${target.id}`,
        stationId: target.id,
        stationName: target.name,
        category,
        subType: target.kind === 'game' ? target.stationType : target.tableSize,
        mode: target.kind === 'pool' ? target.mode : 'TIMER',
        startTime: target.startTime,
        startedAt: target.sessionStartedAt,
        endedAt: now,
        elapsedSeconds: finalElapsedSeconds,
        gamesPlayed: target.kind === 'pool' ? target.gamesPlayed : 0,
        timeCost: costs.timeCost,
        orderCost: costs.orderCost,
        grandTotal: costs.grandTotal,
        orders: [...target.orders],
        printed,
      };

      setHistoryState((prev) => [historyEntry, ...prev]);

      setRevenue((prev) => {
        const gameRevenueToday = prev.gameRevenueToday + costs.timeCost;
        const posRevenueToday = prev.posRevenueToday + costs.orderCost;
        const totalRevenueToday = gameRevenueToday + posRevenueToday;

        const dayIndex = new Date(now).getDay();
        const adjustedDay = dayIndex === 0 ? 6 : dayIndex - 1;
        const nextWeekly: [number, number, number, number, number, number, number] = [
          ...prev.weeklyData,
        ] as [number, number, number, number, number, number, number];
        nextWeekly[adjustedDay] += costs.grandTotal;

        return {
          ...prev,
          gameRevenueToday,
          posRevenueToday,
          totalRevenueToday,
          weeklyData: nextWeekly,
        };
      });

      if (category === 'ps4') {
        setPs4Stations((prev) =>
          prev.map((s) =>
            s.id === stationId
              ? {
                  ...s,
                  status: 'IDLE',
                  accumulatedMs: 0,
                  lastStartedAt: null,
                  elapsedSeconds: 0,
                  startTime: null,
                  sessionStartedAt: null,
                  alertFired: false,
                  alarmRinging: false,
                  assignedPlayerId: undefined,
                  sessionAllocatedSeconds: undefined,
                  orders: [],
                }
              : s,
          ),
        );
      } else {
        setPoolTables((prev) =>
          prev.map((t) =>
            t.id === stationId
              ? {
                  ...t,
                  status: 'IDLE',
                  accumulatedMs: 0,
                  lastStartedAt: null,
                  elapsedSeconds: 0,
                  gamesPlayed: 0,
                  startTime: null,
                  sessionStartedAt: null,
                  alertFired: false,
                  alarmRinging: false,
                  assignedPlayerId: undefined,
                  sessionAllocatedSeconds: undefined,
                  orders: [],
                }
              : t,
          ),
        );
      }

      return historyEntry;
    },
    [ps4Stations, poolTables, calculateStationCosts, refundUnusedPlayerTimeForStation],
  );

  const addStation = useCallback(
    (type: GameStationType | 'pool', customName?: string, tableSize?: PoolTableSize) => {
      const id = Date.now();
      if (type === 'pool') {
        const defaultName = `ခုံသေး - ${poolTables.length + 1}`;
        const name = (customName ?? defaultName).trim() || defaultName;
        const inferredSize = tableSize ?? inferPoolTableSize(name, undefined);
        const newTable: PoolTable = {
          id,
          kind: 'pool',
          name,
          tableSize: inferredSize,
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
          alarmRinging: false,
          orders: [],
        };
        setPoolTables((prev) => [...prev, newTable]);
      } else {
        const countOfType = ps4Stations.filter((x) => x.stationType === type).length + 1;
        const defaultName =
          type === 'computer'
            ? `Computer - ${countOfType}`
            : `TV - ${ps4Stations.length + 1} (${type.toUpperCase()})`;
        const name = (customName ?? defaultName).trim() || defaultName;
        const newStation: GameStation = {
          id,
          kind: 'game',
          name,
          stationType: type,
          status: 'IDLE',
          accumulatedMs: 0,
          lastStartedAt: null,
          elapsedSeconds: 0,
          targetDurationSeconds: null,
          startTime: null,
          sessionStartedAt: null,
          alertFired: false,
          alarmRinging: false,
          orders: [],
        };
        setPs4Stations((prev) => [...prev, newStation]);
      }
    },
    [poolTables.length, ps4Stations],
  );

  const removeStation = useCallback(
    (category: StationCategory, id: number): { ok: boolean; reason?: string } => {
      const list: AnyStation[] = category === 'ps4' ? ps4Stations : poolTables;
      const target = list.find((x) => x.id === id);
      if (!target) return { ok: false, reason: 'Station not found' };
      if (
        target.status === 'RUNNING' ||
        target.status === 'PAUSED' ||
        target.elapsedSeconds > 0 ||
        target.orders.length > 0
      ) {
        return {
          ok: false,
          reason: 'Station has active time or unpaid orders. Checkout before removing.',
        };
      }
      if (category === 'ps4') {
        setPs4Stations((prev) => prev.filter((s) => s.id !== id));
      } else {
        setPoolTables((prev) => prev.filter((t) => t.id !== id));
      }
      return { ok: true };
    },
    [ps4Stations, poolTables],
  );

  const addProduct = useCallback((name: string, price: number, category: ProductCategory) => {
    const trimmed = name.trim();
    if (!trimmed || !Number.isFinite(price) || price < 0) return;
    setProducts((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: trimmed,
        price,
        category,
      },
    ]);
  }, []);

  const removeProduct = useCallback((id: number) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const updateSettings = useCallback((patch: Partial<TimerSettings>) => {
    setSettingsState((prev) => ({
      ...prev,
      ...patch,
    }));
  }, []);

  const addPreset = useCallback(
    (label: string, durationSeconds: number, category: StationCategory | 'all' = 'all') => {
      const trimmed = label.trim();
      if (!trimmed || durationSeconds <= 0) return;
      setPresetsState((prev) => [
        ...prev,
        {
          id: `preset-${Date.now()}`,
          label: trimmed,
          durationSeconds: Math.floor(durationSeconds),
          category,
        },
      ]);
    },
    [],
  );

  const removePreset = useCallback((presetId: string) => {
    setPresetsState((prev) => prev.filter((p) => p.id !== presetId));
  }, []);

  const clearHistory = useCallback(() => {
    setHistoryState([]);
  }, []);

  const applyRestoredStore = useCallback((restored: PersistedTimerStore) => {
    setSettingsState(restored.settings);
    setPresetsState(restored.presets);
    setHistoryState(restored.history);
    setPs4Stations(restored.ps4Stations);
    setPoolTables(restored.poolTables);
    setProducts(restored.products);
    setRevenue(restored.revenue);
  }, []);

  return {
    settings,
    presets,
    history,
    ps4Stations,
    poolTables,
    products,
    revenue,
    hasRunningTimers,
    ringingStations,
    calculateStationCosts,
    toggleStationTimer,
    startPlayerSessionOnStation,
    stopStationAlarm,
    stopAllAlarms,
    snoozeStationAlarm,
    resetStationTimer,
    setStationPreset,
    togglePoolMode,
    addPoolGame,
    orderProductToStation,
    removeOrderFromStation,
    confirmCheckout,
    addStation,
    removeStation,
    addProduct,
    removeProduct,
    updateSettings,
    addPreset,
    removePreset,
    clearHistory,
    applyRestoredStore,
    syncWithNow,
  };
}
