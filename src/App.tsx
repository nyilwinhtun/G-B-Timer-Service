import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  BellOff,
  BellRing,
  CheckCircle2,
  Coffee,
  Disc,
  Download,
  Gamepad2,
  Globe,
  Layers,
  Lock,
  Moon,
  Plus,
  Receipt,
  Settings,
  Smartphone,
  Sun,
  Trash2,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AppLogo } from './components/AppLogo';
import {
  AddProductForm,
  AddStationModal,
  AlarmAlertModal,
  CheckoutModal,
  SettingsModal,
  StationOrderModal,
} from './components/Modals';
import { PlayersModal } from './components/PlayersModal';
import {
  PlayersTimeBankView,
  StationPlayerStartModal,
} from './components/PlayersTimeBankView';
import { formatHumanDuration, StationCard } from './components/StationCard';
import { usePlayers, usePWAInstall, useSound, useTimer, useWakeLock } from './hooks';
import { AnyStation, PosCategory, StationCategory, THEME_PALETTES, ThemeMode } from './types/timer';
import { exportBackupData, formatDurationHMS, importBackupData } from './utils/storage';

type NavTab = 'all' | 'ps4' | 'pool' | 'players' | 'pos' | 'analytics';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('all');
  const [posFilter, setPosFilter] = useState<PosCategory>('ALL');
  const [activeOrderStation, setActiveOrderStation] = useState<{
    category: StationCategory;
    stationId: number;
  } | null>(null);
  const [activeCheckoutStation, setActiveCheckoutStation] = useState<{
    category: StationCategory;
    stationId: number;
  } | null>(null);
  const [activePlayerStartStation, setActivePlayerStartStation] = useState<{
    category: StationCategory;
    stationId: number;
  } | null>(null);
  const [isAddStationOpen, setIsAddStationOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPlayersModalOpen, setIsPlayersModalOpen] = useState(false);
  const [alertBannerStation, setAlertBannerStation] = useState<string | null>(null);
  const [refundToastMessage, setRefundToastMessage] = useState<string | null>(null);

  const handleTargetReached = useCallback((station: AnyStation) => {
    setAlertBannerStation(station.name);
  }, []);

  const playersManager = usePlayers();

  const triggerRefundToast = useCallback((message: string) => {
    setRefundToastMessage(message);
    window.setTimeout(() => {
      setRefundToastMessage((prev) => (prev === message ? null : prev));
    }, 6000);
  }, []);

  const {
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
  } = useTimer({
    onTargetReached: (station) => {
      handleTargetReached(station);
    },
    onPlayerSessionStart: (playerId, allocatedSeconds, stationName) => {
      return playersManager.recordSessionStart(playerId, allocatedSeconds, stationName);
    },
    onPlayerSessionRefund: (playerId, refundSeconds, stationName) => {
      const res = playersManager.recordSessionRefund(playerId, refundSeconds, stationName);
      const playerName =
        res.player?.name ??
        playersManager.getPlayerById(playerId)?.name ??
        'Player';
      if (refundSeconds > 0) {
        triggerRefundToast(
          `Returned ${formatHumanDuration(refundSeconds)} to ${playerName}'s balance.`,
        );
      }
    },
  });

  const sound = useSound({
    soundEnabled: settings.soundEnabled,
    vibrationEnabled: settings.vibrationEnabled,
    uiSoundEnabled: settings.uiSoundEnabled,
    uiVibrationEnabled: settings.uiVibrationEnabled,
    buttonSoundEnabled: settings.uiSoundEnabled,
    buttonVibrationEnabled: settings.uiVibrationEnabled,
    volume: settings.soundVolume,
    alarmTone: settings.alarmTone,
    onToggleSound: (enabled) => updateSettings({ soundEnabled: enabled }),
    onToggleVibration: (enabled) => updateSettings({ vibrationEnabled: enabled }),
    onToggleUiSound: (enabled) =>
      updateSettings({ uiSoundEnabled: enabled, buttonSoundEnabled: enabled }),
    onToggleUiVibration: (enabled) =>
      updateSettings({ uiVibrationEnabled: enabled, buttonVibrationEnabled: enabled }),
    onToggleButtonSound: (enabled) =>
      updateSettings({ uiSoundEnabled: enabled, buttonSoundEnabled: enabled }),
    onToggleButtonVibration: (enabled) =>
      updateSettings({ uiVibrationEnabled: enabled, buttonVibrationEnabled: enabled }),
    onChangeAlarmTone: (tone) => updateSettings({ alarmTone: tone }),
    onSafetyAutoStop: () => {
      stopAllAlarms();
      setAlertBannerStation(null);
    },
  });

  const playUiClick = useCallback(() => {
    if (!settings.uiSoundEnabled) return;
    sound.playUiClick();
  }, [settings.uiSoundEnabled, sound]);

  const triggerUiVibrate = useCallback(
    (pattern: number | number[] = 35) => {
      if (!settings.uiVibrationEnabled) return false;
      return sound.triggerUiVibrate(pattern);
    },
    [settings.uiVibrationEnabled, sound],
  );

  const handleUiTap = useCallback(() => {
    playUiClick();
    triggerUiVibrate(35);
  }, [playUiClick, triggerUiVibrate]);

  // Drive continuous Web Audio API alarm loop + mobile vibration whenever any station is ringing
  useEffect(() => {
    if (ringingStations.length > 0) {
      sound.startContinuousAlarm(settings.alarmTone);
    } else {
      sound.stopContinuousAlarm();
    }
  }, [
    ringingStations.length,
    settings.alarmTone,
    sound.startContinuousAlarm,
    sound.stopContinuousAlarm,
  ]);

  const wakeLock = useWakeLock({
    enabled: settings.wakeLockEnabled,
    active: hasRunningTimers,
  });

  const pwaInstall = usePWAInstall();

  const isLight = settings.theme === 'light';
  const lang = settings.lang;
  const themePalette = THEME_PALETTES[settings.theme] ?? THEME_PALETTES.dark;

  const allStations = useMemo(
    () => [...ps4Stations, ...poolTables],
    [ps4Stations, poolTables],
  );

  const runningCount = useMemo(
    () => allStations.filter((s) => s.status === 'RUNNING').length,
    [allStations],
  );

  const overTargetStations = useMemo(
    () =>
      allStations.filter(
        (s) =>
          s.targetDurationSeconds !== null &&
          s.targetDurationSeconds > 0 &&
          s.elapsedSeconds >= s.targetDurationSeconds,
      ),
    [allStations],
  );

  // Resolve live station objects for modals
  const currentOrderStation = useMemo(() => {
    if (!activeOrderStation) return null;
    const list = activeOrderStation.category === 'ps4' ? ps4Stations : poolTables;
    return list.find((s) => s.id === activeOrderStation.stationId) ?? null;
  }, [activeOrderStation, ps4Stations, poolTables]);

  const currentCheckoutStation = useMemo(() => {
    if (!activeCheckoutStation) return null;
    const list = activeCheckoutStation.category === 'ps4' ? ps4Stations : poolTables;
    return list.find((s) => s.id === activeCheckoutStation.stationId) ?? null;
  }, [activeCheckoutStation, ps4Stations, poolTables]);

  const currentPlayerStartStation = useMemo(() => {
    if (!activePlayerStartStation) return null;
    const list = activePlayerStartStation.category === 'ps4' ? ps4Stations : poolTables;
    return list.find((s) => s.id === activePlayerStartStation.stationId) ?? null;
  }, [activePlayerStartStation, ps4Stations, poolTables]);

  const currentCheckoutCosts = useMemo(
    () => (currentCheckoutStation ? calculateStationCosts(currentCheckoutStation) : null),
    [currentCheckoutStation, calculateStationCosts],
  );

  const handleStartStationForPlayer = useCallback(
    (
      category: StationCategory,
      stationId: number,
      playerId: string,
      durationSeconds: number,
    ) => {
      if (settings.soundEnabled || settings.uiSoundEnabled) {
        sound.unlockAudio();
      }
      const res = startPlayerSessionOnStation(
        category,
        stationId,
        playerId,
        durationSeconds,
      );
      if (res.ok) {
        if (settings.uiSoundEnabled) {
          sound.playTone('start');
        }
        if (settings.uiVibrationEnabled) {
          triggerUiVibrate(70);
        }
      }
      return res;
    },
    [
      settings.soundEnabled,
      settings.uiSoundEnabled,
      settings.uiVibrationEnabled,
      sound,
      startPlayerSessionOnStation,
      triggerUiVibrate,
    ],
  );

  const handleExportBackup = useCallback(() => {
    exportBackupData({
      settings,
      presets,
      history,
      ps4Stations,
      poolTables,
      products,
      revenue,
      players: playersManager.players,
    });
  }, [
    settings,
    presets,
    history,
    ps4Stations,
    poolTables,
    products,
    revenue,
    playersManager.players,
  ]);

  const handleImportBackup = useCallback(
    async (file: File, mode: 'replace' | 'merge') => {
      const res = await importBackupData(file, { mode });
      if (res.ok && res.data) {
        applyRestoredStore(res.data);
        playersManager.replacePlayers(res.data.players);
      }
      return res;
    },
    [applyRestoredStore, playersManager],
  );

  const handleToggleTimer = (category: StationCategory, id: number, isRunning: boolean) => {
    if (settings.soundEnabled || settings.uiSoundEnabled) {
      sound.unlockAudio();
    }
    toggleStationTimer(category, id);
    if (settings.uiSoundEnabled) {
      sound.playTone(isRunning ? 'pause' : 'start');
    }
    if (settings.uiVibrationEnabled) {
      triggerUiVibrate(70);
    }
  };

  const handleStopStationAlarm = (category: StationCategory, id: number) => {
    stopStationAlarm(category, id);
    setAlertBannerStation(null);
  };

  const handleStopAllAlarms = () => {
    stopAllAlarms();
    sound.stopContinuousAlarm();
    setAlertBannerStation(null);
  };

  const handleSnoozeStationAlarm = (
    category: StationCategory,
    id: number,
    extraSeconds = 300,
  ) => {
    if (settings.soundEnabled || settings.uiSoundEnabled) {
      sound.unlockAudio();
    }
    snoozeStationAlarm(category, id, extraSeconds);
    setAlertBannerStation(null);
    handleUiTap();
  };

  const handleResetTimer = (category: StationCategory, id: number) => {
    resetStationTimer(category, id);
    handleUiTap();
  };

  const handleConfirmCheckout = (
    category: StationCategory,
    stationId: number,
    printed: boolean,
  ) => {
    const entry = confirmCheckout(category, stationId, printed);
    if (entry) {
      if (settings.uiSoundEnabled) {
        sound.playTone('checkout');
      }
      if (settings.uiVibrationEnabled) {
        triggerUiVibrate([120, 60, 160]);
      }
    }
    setActiveCheckoutStation(null);
  };

  const handleRemoveStation = (category: StationCategory, id: number) => {
    const res = removeStation(category, id);
    if (!res.ok && res.reason) {
      window.alert(res.reason);
    }
  };

  const toggleLightDark = () => {
    const order: ThemeMode[] = ['dark', 'emerald', 'ocean', 'light'];
    const currentIndex = order.indexOf(settings.theme);
    const nextTheme = order[(currentIndex + 1) % order.length];
    updateSettings({ theme: nextTheme });
    handleUiTap();
  };

  const toggleLanguage = () => {
    updateSettings({ lang: lang === 'my' ? 'en' : 'my' });
    handleUiTap();
  };

  const visibleStations = useMemo(() => {
    if (activeTab === 'ps4') return ps4Stations;
    if (activeTab === 'pool') return poolTables;
    return allStations;
  }, [activeTab, ps4Stations, poolTables, allStations]);

  const sharedPlayersViewProps = {
    players: playersManager.players,
    filteredPlayers: playersManager.filteredPlayers,
    searchQuery: playersManager.searchQuery,
    onSearchChange: playersManager.setSearchQuery,
    onCreatePlayer: (input: Parameters<typeof playersManager.createPlayer>[0]) => {
      const res = playersManager.createPlayer(input);
      if (res.ok) handleUiTap();
      return res;
    },
    onEditPlayer: playersManager.editPlayer,
    onDeletePlayer: playersManager.deletePlayer,
    onAddTime: (id: string, sec: number, note?: string) => {
      const res = playersManager.addPlayerTime(id, sec, note);
      if (res.ok) handleUiTap();
      return res;
    },
    onDeductTime: (id: string, sec: number, note?: string) => {
      const res = playersManager.deductPlayerTime(id, sec, note);
      if (res.ok) handleUiTap();
      return res;
    },
    onSetBalance: (id: string, sec: number, note?: string) => {
      const res = playersManager.setPlayerBalance(id, sec, note);
      if (res.ok) handleUiTap();
      return res;
    },
    stations: allStations,
    onStartStationForPlayer: handleStartStationForPlayer,
    isLight,
    theme: settings.theme,
    lang,
  };

  useEffect(() => {
    document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [
    activeOrderStation,
    activeCheckoutStation,
    activePlayerStartStation,
    isAddStationOpen,
    isSettingsOpen,
    isPlayersModalOpen,
    ringingStations.length,
  ]);

  return (
    <div className="min-h-screen w-full max-w-full pb-28">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-3.5 pb-24 space-y-4">
        {/* Top Glassmorphism Header */}
        <header
          className={`rounded-2xl backdrop-blur-md border p-3.5 sm:p-4 transition-colors ${themePalette.surfaceCard}`}
        >
          <div className="flex items-center justify-between gap-2.5 flex-wrap">
            {/* Brand Logo + Live Status */}
            <div className="flex items-center gap-3 min-w-0">
              <AppLogo className={`w-11 h-11 rounded-2xl shadow-lg ${themePalette.logoShadow}`} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-extrabold truncate">
                    {settings.shopName}
                  </h1>
                  <span className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${themePalette.accentSoftBtn}`}>
                    <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${themePalette.accentDot}`} />
                    {runningCount} {lang === 'my' ? 'လည်ပတ်နေဆဲ' : 'ACTIVE'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-mono tabular-nums truncate">
                  {lang === 'my' ? 'ယနေ့ဝင်ငွေ - ' : 'Today: '}
                  <span className="font-bold text-emerald-400">
                    {revenue.totalRevenueToday.toLocaleString()} MMK
                  </span>
                </p>
              </div>
            </div>

            {/* Quick Utility Pill Bar (Thumb-Friendly) */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Prominent "Players / Members" Header Button */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  setIsPlayersModalOpen(true);
                  handleUiTap();
                }}
                title="Players / Members Time Bank"
                className={`h-10 px-3 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-sm ${themePalette.accentSoftBtn}`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {lang === 'my' ? 'Players / Members' : 'Players / Members'}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums font-extrabold ${themePalette.accentSolidBtn}`}
                >
                  {playersManager.players.length}
                </span>
              </motion.button>

              {/* Sound Toggle */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={sound.toggleSound}
                title="Toggle Sound"
                className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                  settings.soundEnabled
                    ? themePalette.accentSoftBtn
                    : isLight
                      ? 'bg-slate-100 border-slate-200 text-slate-400'
                      : 'bg-white/5 border-white/10 text-slate-500'
                }`}
              >
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </motion.button>

              {/* Vibration Toggle */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={sound.toggleVibration}
                title="Toggle Haptic Vibration"
                className={`hidden sm:flex w-10 h-10 rounded-xl border items-center justify-center transition-colors ${
                  settings.vibrationEnabled
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-400'
                    : isLight
                      ? 'bg-slate-100 border-slate-200 text-slate-400'
                      : 'bg-white/5 border-white/10 text-slate-500'
                }`}
              >
                <Smartphone className="w-4 h-4" />
              </motion.button>

              {/* WakeLock Toggle */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() =>
                  updateSettings({ wakeLockEnabled: !settings.wakeLockEnabled })
                }
                title="Screen Wake Lock"
                className={`hidden sm:flex w-10 h-10 rounded-xl border items-center justify-center transition-colors ${
                  wakeLock.isLocked
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                    : settings.wakeLockEnabled
                      ? themePalette.accentSoftBtn
                      : isLight
                        ? 'bg-slate-100 border-slate-200 text-slate-400'
                        : 'bg-white/5 border-white/10 text-slate-500'
                }`}
              >
                <Lock className="w-4 h-4" />
              </motion.button>

              {/* Language Toggle */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={toggleLanguage}
                title="Switch Language"
                className={`h-10 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 text-slate-700'
                    : 'bg-white/5 border-white/10 text-slate-200'
                }`}
              >
                <Globe className={`w-3.5 h-3.5 ${themePalette.accentText}`} />
                <span className="uppercase">{lang}</span>
              </motion.button>

              {/* Theme Cycle Toggle */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={toggleLightDark}
                title={`Theme: ${themePalette.label} (Click to cycle)`}
                className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 text-amber-500'
                    : `${themePalette.accentSoftBtn}`
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {isLight ? (
                    <motion.span
                      key="sun"
                      initial={{ rotate: -45, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: 45, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <Sun className="w-4 h-4" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="moon"
                      initial={{ rotate: 45, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      exit={{ rotate: -45, opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <Moon className="w-4 h-4" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              {/* Subtle Install App Header Pill when installable */}
              {pwaInstall.isInstallable && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    void pwaInstall.promptInstall();
                    handleUiTap();
                  }}
                  title="Install App"
                  className={`h-10 px-3 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-sm ${themePalette.accentSoftBtn}`}
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">
                    {lang === 'my' ? 'Install App' : 'Install App'}
                  </span>
                </motion.button>
              )}

              {/* Settings Button */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsSettingsOpen(true)}
                title="Settings"
                className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 text-slate-700'
                    : 'bg-white/5 border-white/10 text-slate-200'
                }`}
              >
                <Settings className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </header>

        {/* Auto-Refund Confirmation Toast Banner when stopping a player session early */}
        <AnimatePresence>
          {refundToastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              className="rounded-2xl backdrop-blur-md bg-emerald-500/20 border-2 border-emerald-400/60 p-3.5 flex items-center justify-between gap-3 shadow-lg shadow-emerald-500/20"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="text-xs sm:text-sm font-extrabold text-emerald-200">
                  {refundToastMessage}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRefundToastMessage(null)}
                className="text-emerald-200 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Time-Up / Over Target Alert Banner */}
        <AnimatePresence>
          {(overTargetStations.length > 0 || alertBannerStation) && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                x: [0, -4, 4, -3, 3, 0],
              }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.45 }}
              className="rounded-2xl backdrop-blur-md bg-rose-500/20 border-2 border-rose-500/60 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-rose-500/25"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 animate-pulse shadow-md shadow-rose-500/40">
                  <BellRing className="w-5 h-5 animate-bounce" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                    {lang === 'my' ? 'အချိန်ပြည့် သတိပေးချက်' : "Time's Up Alarm"}
                  </p>
                  <p className="text-sm font-bold text-white truncate">
                    {overTargetStations.length > 0
                      ? overTargetStations.map((s) => s.name).join(', ')
                      : alertBannerStation}{' '}
                    — {lang === 'my' ? 'သတ်မှတ်ချိန် ပြည့်သွားပါပြီ' : 'Target time completed!'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {overTargetStations.length === 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSnoozeStationAlarm(
                        overTargetStations[0].kind === 'game' ? 'ps4' : 'pool',
                        overTargetStations[0].id,
                        300,
                      )
                    }
                    className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border border-amber-400/40 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {lang === 'my' ? '+၅ မိနစ်' : 'Snooze +5m'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleStopAllAlarms}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-extrabold bg-rose-500 hover:bg-rose-400 text-white border border-rose-400 shadow-md shadow-rose-500/30 flex items-center gap-1.5"
                >
                  <BellOff className="w-3.5 h-3.5" />
                  {lang === 'my' ? 'အသံပိတ်မည်' : 'Stop Alarm'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick KPI Summary Strip */}
        <section className="grid grid-cols-3 gap-2.5">
          <div
            className={`rounded-2xl backdrop-blur-md border p-3 ${themePalette.surfaceCard}`}
          >
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Activity className={`w-3.5 h-3.5 ${themePalette.accentText}`} />
              {lang === 'my' ? 'ကစားနေဆဲ' : 'Active'}
            </span>
            <p className="text-lg sm:text-xl font-mono font-extrabold tabular-nums mt-0.5">
              {runningCount}{' '}
              <span className="text-xs font-normal text-slate-400">
                / {allStations.length}
              </span>
            </p>
          </div>

          <div
            className={`rounded-2xl backdrop-blur-md border p-3 ${themePalette.surfaceCard}`}
          >
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" />
              {lang === 'my' ? 'ဂိမ်းဝင်ငွေ' : 'Sessions'}
            </span>
            <p className={`text-sm sm:text-lg font-mono font-extrabold tabular-nums mt-0.5 truncate ${themePalette.accentText}`}>
              {revenue.gameRevenueToday.toLocaleString()}
            </p>
          </div>

          <div
            className={`rounded-2xl backdrop-blur-md border p-3 ${themePalette.surfaceCard}`}
          >
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Coffee className="w-3.5 h-3.5 text-amber-400" />
              {lang === 'my' ? 'စားသောက်ဖိုး' : 'POS Sales'}
            </span>
            <p className="text-sm sm:text-lg font-mono font-extrabold tabular-nums text-amber-400 mt-0.5 truncate">
              {revenue.posRevenueToday.toLocaleString()}
            </p>
          </div>
        </section>

        {/* Main Content Views with AnimatePresence */}
        <AnimatePresence mode="wait">
          {(activeTab === 'all' || activeTab === 'ps4' || activeTab === 'pool') && (
            <motion.main
              key={`stations-${activeTab}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="space-y-4"
            >
              {/* Action bar */}
              <div className="flex items-center justify-between gap-2">
                <h2 className={`text-sm font-bold flex items-center gap-2 ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                  <span className={`w-2 h-2 rounded-full ${themePalette.accentDot}`} />
                  {activeTab === 'all'
                    ? lang === 'my'
                      ? 'စက်နှင့် ဘိလိယက်ခုံ အားလုံး'
                      : 'All Gaming & Pool Stations'
                    : activeTab === 'ps4'
                      ? lang === 'my'
                        ? 'ဂိမ်းစက်များ (PS4 / PS5 / PC)'
                        : 'Game Consoles & PCs'
                      : lang === 'my'
                        ? 'ဘိလိယက်ခုံများ'
                        : 'Billiards & Pool Tables'}{' '}
                  ({visibleStations.length})
                </h2>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setIsAddStationOpen(true)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${themePalette.accentSoftBtn}`}
                >
                  <Plus className="w-4 h-4" />
                  <span>{lang === 'my' ? 'စက်/ခုံ ထည့်ရန်' : 'Add Station'}</span>
                </motion.button>
              </div>

              {/* Responsive Grid of Station Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleStations.map((station) => (
                  <StationCard
                    key={`${station.kind}-${station.id}`}
                    station={station}
                    costs={calculateStationCosts(station)}
                    presets={presets}
                    poolGameRate={settings.poolGameRate}
                    players={playersManager.players}
                    assignedPlayer={playersManager.getPlayerById(station.assignedPlayerId)}
                    isLight={isLight}
                    theme={settings.theme}
                    lang={lang}
                    onToggleTimer={handleToggleTimer}
                    onResetTimer={handleResetTimer}
                    onSelectPreset={setStationPreset}
                    onTogglePoolMode={togglePoolMode}
                    onAddPoolGame={(id) => {
                      addPoolGame(id);
                      handleUiTap();
                    }}
                    onOpenOrderModal={(category, st) =>
                      setActiveOrderStation({ category, stationId: st.id })
                    }
                    onOpenCheckoutModal={(category, st) =>
                      setActiveCheckoutStation({ category, stationId: st.id })
                    }
                    onOpenPlayerStartModal={(category, st) =>
                      setActivePlayerStartStation({ category, stationId: st.id })
                    }
                    onStartPlayerSession={handleStartStationForPlayer}
                    onRemoveStation={handleRemoveStation}
                    onStopAlarm={handleStopStationAlarm}
                    onSnoozeAlarm={(category, id) =>
                      handleSnoozeStationAlarm(category, id, 300)
                    }
                  />
                ))}
              </div>
            </motion.main>
          )}

          {activeTab === 'players' && (
            <motion.main
              key="players-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
            >
              <PlayersTimeBankView {...sharedPlayersViewProps} />
            </motion.main>
          )}

          {activeTab === 'pos' && (
            <motion.main
              key="pos-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="space-y-4"
            >
              <AddProductForm
                isLight={isLight}
                theme={settings.theme}
                lang={lang}
                onAddProduct={(name, price, cat) => {
                  addProduct(name, price, cat);
                  handleUiTap();
                }}
              />

              {/* Category Filter */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                {(['ALL', 'DRINKS', 'SNACKS', 'BEER', 'LIQUOR', 'CIGARETTE'] as PosCategory[]).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPosFilter(cat)}
                      className={`min-h-[38px] px-4 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                        posFilter === cat
                          ? themePalette.accentSolidBtn
                          : isLight
                            ? 'bg-white border-slate-200 text-slate-600'
                            : 'bg-white/5 border-white/10 text-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ),
                )}
              </div>

              {/* Menu Items Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {products
                  .filter((p) => posFilter === 'ALL' || p.category === posFilter)
                  .map((product) => (
                    <motion.div
                      layout
                      key={product.id}
                      className={`rounded-2xl backdrop-blur-md border p-4 flex items-center justify-between gap-3 ${themePalette.surfaceCard}`}
                    >
                      <div className="min-w-0">
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${themePalette.accentSoftBtn}`}>
                          {product.category}
                        </span>
                        <h4 className="font-bold text-sm mt-1.5 truncate">
                          {product.name}
                        </h4>
                        <p className="text-sm font-mono font-extrabold tabular-nums text-emerald-400 mt-0.5">
                          {product.price.toLocaleString()} MMK
                        </p>
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => removeProduct(product.id)}
                        className="w-10 h-10 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </motion.div>
                  ))}
              </div>
            </motion.main>
          )}

          {activeTab === 'analytics' && (
            <motion.main
              key="analytics-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="space-y-4"
            >
              {/* Revenue Breakdown Card */}
              <div
                className={`rounded-2xl backdrop-blur-md border p-5 space-y-4 ${themePalette.surfaceCard}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-base flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-emerald-400" />
                      {lang === 'my' ? 'ယနေ့ ဝင်ငွေ အနှစ်ချုပ်' : "Today's Revenue Summary"}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {lang === 'my'
                        ? 'စုစုပေါင်း ငွေရှင်းပြီးသည့် မှတ်တမ်းများ'
                        : 'Real-time billing and POS analytics'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 block">
                      {lang === 'my' ? 'စုစုပေါင်း' : 'Grand Total'}
                    </span>
                    <span className="text-xl font-mono font-extrabold tabular-nums text-emerald-400">
                      {revenue.totalRevenueToday.toLocaleString()} MMK
                    </span>
                  </div>
                </div>

                {/* Weekly Mini Bar Chart */}
                <div className="pt-2">
                  <span className="text-xs font-semibold text-slate-400 block mb-3">
                    {lang === 'my' ? 'အပတ်စဉ် ဝင်ငွေပြဂရပ်' : 'Weekly Performance'}
                  </span>
                  <div className={`grid grid-cols-7 gap-2 items-end h-28 pt-4 px-2 rounded-xl border ${themePalette.surfaceSubtle}`}>
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                      const val = revenue.weeklyData[idx] || 0;
                      const maxVal = Math.max(...revenue.weeklyData, 10000);
                      const heightPct = Math.max(10, Math.round((val / maxVal) * 100));
                      return (
                        <div
                          key={day}
                          className="flex flex-col items-center justify-end h-full gap-1.5"
                        >
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${heightPct}%` }}
                            transition={{ duration: 0.4, delay: idx * 0.04 }}
                            className={`w-full max-w-[28px] rounded-t-lg ${
                              val > 0
                                ? themePalette.chartBarGradient
                                : isLight
                                  ? 'bg-slate-300/60'
                                  : 'bg-white/10'
                            }`}
                          />
                          <span className="text-[10px] font-mono text-slate-400">
                            {day}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Recent Checkout History Logs */}
              <div
                className={`rounded-2xl backdrop-blur-md border p-5 space-y-3 ${themePalette.surfaceCard}`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <Receipt className={`w-4 h-4 ${themePalette.accentText}`} />
                    {lang === 'my'
                      ? `ငွေရှင်းပြီးသည့် မှတ်တမ်းများ (${history.length})`
                      : `Checkout History (${history.length})`}
                  </h3>
                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="text-xs font-semibold text-rose-400 hover:underline"
                    >
                      {lang === 'my' ? 'မှတ်တမ်းရှင်းမည်' : 'Clear History'}
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    {lang === 'my'
                      ? 'ငွေရှင်းထားသည့် မှတ်တမ်း မရှိသေးပါ'
                      : 'No completed checkouts yet today.'}
                  </p>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {history.map((log) => (
                      <div
                        key={log.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${themePalette.surfaceSubtle}`}
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-sm truncate">{log.stationName}</p>
                          <p className="text-slate-400 font-mono tabular-nums mt-0.5">
                            {log.mode === 'GAME'
                              ? `${log.gamesPlayed} Games`
                              : formatDurationHMS(log.elapsedSeconds)}{' '}
                            • {log.startTime ?? '--:--'}
                            {log.orders.length > 0 && ` • +${log.orders.length} orders`}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-mono font-extrabold tabular-nums text-sm text-emerald-400 block">
                            {log.grandTotal.toLocaleString()} MMK
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(log.endedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.main>
          )}
        </AnimatePresence>
      </div>

      {/* Fixed Thumb-Friendly Mobile Bottom Navigation Bar */}
      <nav
        className={`fixed bottom-0 inset-x-0 z-40 backdrop-blur-xl border-t px-2 py-2 ${themePalette.surfaceNav}`}
      >
        <div className="max-w-xl mx-auto grid grid-cols-6 gap-1">
          {(
            [
              {
                id: 'all',
                labelEn: 'All',
                labelMy: 'အားလုံး',
                icon: Layers,
                badge: allStations.length,
              },
              {
                id: 'ps4',
                labelEn: 'Gaming',
                labelMy: 'ဂိမ်းစက်',
                icon: Gamepad2,
                badge: ps4Stations.filter((s) => s.status === 'RUNNING').length || undefined,
              },
              {
                id: 'pool',
                labelEn: 'Pool',
                labelMy: 'ဘိလိယက်',
                icon: Disc,
                badge: poolTables.filter((t) => t.status === 'RUNNING').length || undefined,
              },
              {
                id: 'players',
                labelEn: 'Players',
                labelMy: 'အချိန်ဘဏ်',
                icon: Users,
                badge: playersManager.players.length || undefined,
              },
              {
                id: 'pos',
                labelEn: 'POS Menu',
                labelMy: 'စားသောက်',
                icon: Coffee,
              },
              {
                id: 'analytics',
                labelEn: 'Reports',
                labelMy: 'စာရင်း',
                icon: BarChart3,
              },
            ] as {
              id: NavTab;
              labelEn: string;
              labelMy: string;
              icon: typeof Layers;
              badge?: number;
            }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (settings.uiSoundEnabled) {
                    playUiClick();
                  }
                  if (settings.uiVibrationEnabled) {
                    triggerUiVibrate(35);
                  }
                }}
                className={`relative min-h-[50px] rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors border ${
                  isActive
                    ? themePalette.accentSoftBtn
                    : isLight
                      ? 'border-transparent text-slate-500 hover:text-slate-800'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-1">
                  {lang === 'my' ? tab.labelMy : tab.labelEn}
                </span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className={`absolute top-1.5 right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-mono font-extrabold flex items-center justify-center ${themePalette.accentSolidBtn}`}>
                    {tab.badge}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </nav>

      {/* Prominent Time's Up Alarm Modal with Stop Alarm & Snooze +5m */}
      <AlarmAlertModal
        ringingStations={ringingStations}
        calculateStationCosts={calculateStationCosts}
        isLight={isLight}
        theme={settings.theme}
        lang={lang}
        onStopStationAlarm={handleStopStationAlarm}
        onStopAllAlarms={handleStopAllAlarms}
        onSnoozeStationAlarm={handleSnoozeStationAlarm}
        onOpenCheckoutModal={(category, st) =>
          setActiveCheckoutStation({ category, stationId: st.id })
        }
      />

      {/* Players / Members Modal opened from Header Button */}
      <PlayersModal
        isOpen={isPlayersModalOpen}
        onClose={() => setIsPlayersModalOpen(false)}
        {...sharedPlayersViewProps}
      />

      {/* Modals with AnimatePresence */}
      <StationOrderModal
        isOpen={Boolean(currentOrderStation)}
        station={currentOrderStation}
        category={activeOrderStation?.category ?? 'ps4'}
        products={products}
        isLight={isLight}
        theme={settings.theme}
        lang={lang}
        onClose={() => setActiveOrderStation(null)}
        onAddOrder={(cat, stId, prodId) => {
          orderProductToStation(cat, stId, prodId);
          handleUiTap();
        }}
        onRemoveOrder={(cat, stId, prodId) => {
          removeOrderFromStation(cat, stId, prodId);
          handleUiTap();
        }}
      />

      <CheckoutModal
        isOpen={Boolean(currentCheckoutStation)}
        station={currentCheckoutStation}
        category={activeCheckoutStation?.category ?? 'ps4'}
        costs={currentCheckoutCosts}
        shopName={settings.shopName}
        isLight={isLight}
        theme={settings.theme}
        lang={lang}
        onClose={() => setActiveCheckoutStation(null)}
        onConfirmCheckout={handleConfirmCheckout}
      />

      <AddStationModal
        isOpen={isAddStationOpen}
        isLight={isLight}
        theme={settings.theme}
        lang={lang}
        onClose={() => setIsAddStationOpen(false)}
        onAddStation={(type, name, size) => {
          addStation(type, name, size);
          handleUiTap();
        }}
      />

      <StationPlayerStartModal
        isOpen={Boolean(currentPlayerStartStation)}
        station={currentPlayerStartStation}
        category={activePlayerStartStation?.category ?? 'ps4'}
        players={playersManager.players}
        isLight={isLight}
        theme={settings.theme}
        lang={lang}
        onClose={() => setActivePlayerStartStation(null)}
        onStartPlayerSession={handleStartStationForPlayer}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        settings={settings}
        presets={presets}
        isLight={isLight}
        onClose={() => setIsSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onAddPreset={addPreset}
        onRemovePreset={removePreset}
        onTestAlarm={(tone) => sound.testAlarm(tone)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        isInstallable={pwaInstall.isInstallable}
        onInstallApp={pwaInstall.promptInstall}
      />
    </div>
  );
}

export default App;
