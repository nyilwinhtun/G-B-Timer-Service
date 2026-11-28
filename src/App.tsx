import { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  BellRing,
  Coffee,
  Disc,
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
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AppLogo } from './components/AppLogo';
import {
  AddProductForm,
  AddStationModal,
  CheckoutModal,
  SettingsModal,
  StationOrderModal,
} from './components/Modals';
import { StationCard } from './components/StationCard';
import { useSound, useTimer, useWakeLock } from './hooks';
import { AnyStation, PosCategory, StationCategory } from './types/timer';
import { formatDurationHMS } from './utils/storage';

type NavTab = 'all' | 'ps4' | 'pool' | 'pos' | 'analytics';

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
  const [isAddStationOpen, setIsAddStationOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [alertBannerStation, setAlertBannerStation] = useState<string | null>(null);

  const handleTargetReached = useCallback((station: AnyStation) => {
    setAlertBannerStation(station.name);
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
    calculateStationCosts,
    toggleStationTimer,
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
  } = useTimer({
    onTargetReached: (station) => {
      handleTargetReached(station);
      sound.triggerAlert('complete');
    },
  });

  const sound = useSound({
    soundEnabled: settings.soundEnabled,
    vibrationEnabled: settings.vibrationEnabled,
    volume: settings.soundVolume,
    onToggleSound: (enabled) => updateSettings({ soundEnabled: enabled }),
    onToggleVibration: (enabled) => updateSettings({ vibrationEnabled: enabled }),
  });

  const wakeLock = useWakeLock({
    enabled: settings.wakeLockEnabled,
    active: hasRunningTimers,
  });

  const isLight = settings.theme === 'light';
  const lang = settings.lang;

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

  const currentCheckoutCosts = useMemo(
    () => (currentCheckoutStation ? calculateStationCosts(currentCheckoutStation) : null),
    [currentCheckoutStation, calculateStationCosts],
  );

  const handleToggleTimer = (category: StationCategory, id: number, isRunning: boolean) => {
    toggleStationTimer(category, id);
    sound.triggerAlert(isRunning ? 'pause' : 'start');
  };

  const handleResetTimer = (category: StationCategory, id: number) => {
    resetStationTimer(category, id);
    sound.triggerAlert('click');
  };

  const handleConfirmCheckout = (
    category: StationCategory,
    stationId: number,
    printed: boolean,
  ) => {
    const entry = confirmCheckout(category, stationId, printed);
    if (entry) {
      sound.triggerAlert('checkout');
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
    updateSettings({ theme: isLight ? 'dark' : 'light' });
    sound.triggerAlert('click');
  };

  const toggleLanguage = () => {
    updateSettings({ lang: lang === 'my' ? 'en' : 'my' });
    sound.triggerAlert('click');
  };

  const visibleStations = useMemo(() => {
    if (activeTab === 'ps4') return ps4Stations;
    if (activeTab === 'pool') return poolTables;
    return allStations;
  }, [activeTab, ps4Stations, poolTables, allStations]);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden pb-28">
      {/* Subtle Ambient OLED Background Glows */}
      {!isLight && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
          <div className="absolute -top-28 -left-28 w-80 h-80 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="absolute top-1/3 -right-28 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>
      )}

      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-3.5 space-y-4">
        {/* Top Glassmorphism Header */}
        <header
          className={`rounded-2xl backdrop-blur-md border p-3.5 sm:p-4 transition-colors ${
            isLight
              ? 'bg-white/85 border-slate-200/90 shadow-sm'
              : 'bg-white/5 border-white/10'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            {/* Brand Logo + Live Status */}
            <div className="flex items-center gap-3 min-w-0">
              <AppLogo className="w-11 h-11 rounded-2xl shadow-lg shadow-cyan-500/20" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-extrabold truncate">
                    {settings.shopName}
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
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
              {/* Sound Toggle */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={sound.toggleSound}
                title="Toggle Sound"
                className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                  settings.soundEnabled
                    ? 'bg-cyan-500/15 border-cyan-400/30 text-cyan-400'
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
                      ? 'bg-cyan-500/15 border-cyan-400/30 text-cyan-400'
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
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span className="uppercase">{lang}</span>
              </motion.button>

              {/* Light / OLED Dark Toggle */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={toggleLightDark}
                title={isLight ? 'Switch to OLED Dark' : 'Switch to Light Mode'}
                className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 text-amber-500'
                    : 'bg-white/5 border-white/10 text-cyan-300'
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
              className="rounded-2xl backdrop-blur-md bg-rose-500/20 border border-rose-500/50 p-3.5 flex items-center justify-between gap-3 shadow-lg shadow-rose-500/20"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 animate-pulse">
                  <BellRing className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                    {lang === 'my' ? 'အချိန်ပြည့် သတိပေးချက်' : 'Time-Up Alert'}
                  </p>
                  <p className="text-sm font-bold text-white truncate">
                    {overTargetStations.length > 0
                      ? overTargetStations.map((s) => s.name).join(', ')
                      : alertBannerStation}{' '}
                    — {lang === 'my' ? 'သတ်မှတ်ချိန် ပြည့်သွားပါပြီ' : 'Target time completed!'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAlertBannerStation(null)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500/30 hover:bg-rose-500/40 text-white border border-rose-400/40 shrink-0"
              >
                {lang === 'my' ? 'ပိတ်မည်' : 'Dismiss'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick KPI Summary Strip */}
        <section className="grid grid-cols-3 gap-2.5">
          <div
            className={`rounded-2xl backdrop-blur-md border p-3 ${
              isLight ? 'bg-white/85 border-slate-200' : 'bg-white/5 border-white/10'
            }`}
          >
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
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
            className={`rounded-2xl backdrop-blur-md border p-3 ${
              isLight ? 'bg-white/85 border-slate-200' : 'bg-white/5 border-white/10'
            }`}
          >
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" />
              {lang === 'my' ? 'ဂိမ်းဝင်ငွေ' : 'Sessions'}
            </span>
            <p className="text-sm sm:text-lg font-mono font-extrabold tabular-nums text-cyan-400 mt-0.5 truncate">
              {revenue.gameRevenueToday.toLocaleString()}
            </p>
          </div>

          <div
            className={`rounded-2xl backdrop-blur-md border p-3 ${
              isLight ? 'bg-white/85 border-slate-200' : 'bg-white/5 border-white/10'
            }`}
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
                <h2 className="text-sm font-bold text-slate-300 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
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
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-400/30 flex items-center gap-1.5"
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
                    isLight={isLight}
                    lang={lang}
                    onToggleTimer={handleToggleTimer}
                    onResetTimer={handleResetTimer}
                    onSelectPreset={setStationPreset}
                    onTogglePoolMode={togglePoolMode}
                    onAddPoolGame={(id) => {
                      addPoolGame(id);
                      sound.triggerAlert('click');
                    }}
                    onOpenOrderModal={(category, st) =>
                      setActiveOrderStation({ category, stationId: st.id })
                    }
                    onOpenCheckoutModal={(category, st) =>
                      setActiveCheckoutStation({ category, stationId: st.id })
                    }
                    onRemoveStation={handleRemoveStation}
                  />
                ))}
              </div>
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
                lang={lang}
                onAddProduct={(name, price, cat) => {
                  addProduct(name, price, cat);
                  sound.triggerAlert('click');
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
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400'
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
                      className={`rounded-2xl backdrop-blur-md border p-4 flex items-center justify-between gap-3 ${
                        isLight
                          ? 'bg-white/90 border-slate-200'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-400">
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
                className={`rounded-2xl backdrop-blur-md border p-5 space-y-4 ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-white/5 border-white/10'
                }`}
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
                  <div className="grid grid-cols-7 gap-2 items-end h-28 pt-4 px-2 rounded-xl bg-black/20 border border-white/5">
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
                                ? 'bg-gradient-to-t from-cyan-500 to-emerald-400'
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
                className={`rounded-2xl backdrop-blur-md border p-5 space-y-3 ${
                  isLight ? 'bg-white/90 border-slate-200' : 'bg-white/5 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-cyan-400" />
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
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                          isLight
                            ? 'bg-slate-50 border-slate-200'
                            : 'bg-black/30 border-white/10'
                        }`}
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
        className={`fixed bottom-0 inset-x-0 z-40 backdrop-blur-xl border-t px-2 py-2 ${
          isLight
            ? 'bg-white/90 border-slate-200/90 shadow-lg'
            : 'bg-[#03050a]/90 border-white/10'
        }`}
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 gap-1">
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
                  sound.triggerAlert('click');
                }}
                className={`relative min-h-[50px] rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition-colors ${
                  isActive
                    ? 'text-cyan-400 bg-cyan-500/15 border border-cyan-400/30'
                    : isLight
                      ? 'text-slate-500 hover:text-slate-800'
                      : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-1">
                  {lang === 'my' ? tab.labelMy : tab.labelEn}
                </span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="absolute top-1.5 right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-mono font-extrabold bg-emerald-500 text-slate-950 flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </nav>

      {/* Modals with AnimatePresence */}
      <StationOrderModal
        isOpen={Boolean(currentOrderStation)}
        station={currentOrderStation}
        category={activeOrderStation?.category ?? 'ps4'}
        products={products}
        isLight={isLight}
        lang={lang}
        onClose={() => setActiveOrderStation(null)}
        onAddOrder={(cat, stId, prodId) => {
          orderProductToStation(cat, stId, prodId);
          sound.triggerAlert('click');
        }}
        onRemoveOrder={(cat, stId, prodId) => {
          removeOrderFromStation(cat, stId, prodId);
          sound.triggerAlert('click');
        }}
      />

      <CheckoutModal
        isOpen={Boolean(currentCheckoutStation)}
        station={currentCheckoutStation}
        category={activeCheckoutStation?.category ?? 'ps4'}
        costs={currentCheckoutCosts}
        shopName={settings.shopName}
        isLight={isLight}
        lang={lang}
        onClose={() => setActiveCheckoutStation(null)}
        onConfirmCheckout={handleConfirmCheckout}
      />

      <AddStationModal
        isOpen={isAddStationOpen}
        isLight={isLight}
        lang={lang}
        onClose={() => setIsAddStationOpen(false)}
        onAddStation={(type, name, size) => {
          addStation(type, name, size);
          sound.triggerAlert('click');
        }}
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
      />
    </div>
  );
}

export default App;
