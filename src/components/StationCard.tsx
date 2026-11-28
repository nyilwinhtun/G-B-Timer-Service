import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Disc,
  Gamepad2,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
} from 'lucide-react';
import { StationCostBreakdown } from '../hooks/useTimer';
import { AnyStation, StationCategory, TimerPreset } from '../types/timer';
import { CircularTimerRing } from './CircularTimerRing';

export interface StationCardProps {
  station: AnyStation;
  costs: StationCostBreakdown;
  presets: TimerPreset[];
  poolGameRate: number;
  isLight: boolean;
  lang: 'my' | 'en';
  onToggleTimer: (category: StationCategory, id: number, isRunning: boolean) => void;
  onResetTimer: (category: StationCategory, id: number) => void;
  onSelectPreset: (category: StationCategory, id: number, durationSeconds: number | null) => void;
  onTogglePoolMode: (id: number) => void;
  onAddPoolGame: (id: number) => void;
  onOpenOrderModal: (category: StationCategory, station: AnyStation) => void;
  onOpenCheckoutModal: (category: StationCategory, station: AnyStation) => void;
  onRemoveStation: (category: StationCategory, id: number) => void;
}

export function StationCard({
  station,
  costs,
  presets,
  poolGameRate,
  isLight,
  lang,
  onToggleTimer,
  onResetTimer,
  onSelectPreset,
  onTogglePoolMode,
  onAddPoolGame,
  onOpenOrderModal,
  onOpenCheckoutModal,
  onRemoveStation,
}: StationCardProps) {
  const category: StationCategory = station.kind === 'game' ? 'ps4' : 'pool';
  const isRunning = station.status === 'RUNNING';
  const isPaused = station.status === 'PAUSED';
  const isPool = station.kind === 'pool';
  const isGameMode = isPool && station.mode === 'GAME';

  const hasTarget =
    station.targetDurationSeconds !== null && station.targetDurationSeconds > 0;
  const isLowTime =
    hasTarget &&
    costs.remainingSeconds !== null &&
    costs.remainingSeconds > 0 &&
    (costs.remainingSeconds <= 300 ||
      costs.remainingSeconds / (station.targetDurationSeconds ?? 1) <= 0.2);

  const canReset =
    station.elapsedSeconds > 0 ||
    station.status !== 'IDLE' ||
    (isPool && station.gamesPlayed > 0);

  const canCheckout =
    station.elapsedSeconds > 0 ||
    station.orders.length > 0 ||
    (isPool && station.gamesPlayed > 0);

  const canDelete =
    station.status === 'IDLE' &&
    station.elapsedSeconds === 0 &&
    station.orders.length === 0 &&
    (!isPool || station.gamesPlayed === 0);

  // Dynamic card border & glow styles
  const cardStateStyle = (() => {
    if (costs.isOverTarget) {
      return isLight
        ? 'bg-rose-50/90 border-rose-400/70 shadow-lg shadow-rose-500/15'
        : 'bg-rose-950/20 border-rose-500/50 shadow-[0_0_28px_-6px_rgba(244,63,94,0.45)]';
    }
    if (isPaused || isLowTime) {
      return isLight
        ? 'bg-amber-50/90 border-amber-400/70 shadow-lg shadow-amber-500/10'
        : 'bg-amber-950/15 border-amber-500/40 shadow-[0_0_25px_-8px_rgba(245,158,11,0.35)]';
    }
    if (isRunning || (isGameMode && station.gamesPlayed > 0)) {
      return isLight
        ? 'bg-white/95 border-cyan-500/60 shadow-lg shadow-cyan-500/10'
        : 'bg-white/[0.06] border-cyan-400/40 shadow-[0_0_30px_-8px_rgba(6,182,212,0.35)]';
    }
    return isLight
      ? 'bg-white/85 border-slate-200/90 shadow-sm'
      : 'bg-white/5 border-white/10';
  })();

  const renderStationIcon = () => {
    if (station.kind === 'game') {
      if (station.stationType === 'computer') {
        return <Monitor className="w-5 h-5 text-cyan-400" />;
      }
      if (station.stationType === 'ps5') {
        return <Sparkles className="w-5 h-5 text-emerald-400" />;
      }
      return <Gamepad2 className="w-5 h-5 text-cyan-400" />;
    }
    return <Disc className="w-5 h-5 text-emerald-400" />;
  };

  const statusBadge = (() => {
    if (costs.isOverTarget) {
      return {
        label: lang === 'my' ? 'အချိန်ပြည့်' : 'TIME UP',
        classes: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        dot: 'bg-rose-400 animate-ping',
      };
    }
    if (isRunning) {
      return {
        label: lang === 'my' ? 'ကစားနေဆဲ' : 'ACTIVE',
        classes: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        dot: 'bg-emerald-400 animate-pulse',
      };
    }
    if (isPaused) {
      return {
        label: lang === 'my' ? 'ခေတ္တရပ်' : 'PAUSED',
        classes: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        dot: 'bg-amber-400',
      };
    }
    if (isGameMode && station.gamesPlayed > 0) {
      return {
        label: `${station.gamesPlayed} ${lang === 'my' ? 'ပွဲ' : 'GAMES'}`,
        classes: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
        dot: 'bg-cyan-400',
      };
    }
    return {
      label: lang === 'my' ? 'အားလပ်' : 'IDLE',
      classes: isLight
        ? 'bg-slate-200/80 text-slate-600 border-slate-300'
        : 'bg-white/5 text-slate-400 border-white/10',
      dot: 'bg-slate-400',
    };
  })();

  const availablePresets = presets.filter(
    (p) => !p.category || p.category === 'all' || p.category === category,
  );

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={
        costs.isOverTarget
          ? {
              opacity: 1,
              y: 0,
              boxShadow: [
                '0 0 15px -4px rgba(244,63,94,0.35)',
                '0 0 32px -2px rgba(244,63,94,0.65)',
                '0 0 15px -4px rgba(244,63,94,0.35)',
              ],
            }
          : { opacity: 1, y: 0 }
      }
      exit={{ opacity: 0, scale: 0.96 }}
      transition={
        costs.isOverTarget
          ? { boxShadow: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } }
          : { duration: 0.25 }
      }
      className={`relative rounded-2xl backdrop-blur-md border p-4 sm:p-5 flex flex-col justify-between transition-colors ${cardStateStyle}`}
    >
      {/* Card Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
              isLight
                ? 'bg-slate-100 border-slate-200/80'
                : 'bg-white/5 border-white/10'
            }`}
          >
            {renderStationIcon()}
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-base truncate leading-tight">
              {station.name}
            </h3>
            <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
              {isGameMode
                ? `${poolGameRate.toLocaleString()} MMK / ${lang === 'my' ? 'ပွဲ' : 'game'}`
                : `${costs.hourlyRate.toLocaleString()} MMK / hr`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusBadge.classes}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
            {statusBadge.label}
          </span>

          {canDelete && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => onRemoveStation(category, station.id)}
              title={lang === 'my' ? 'ဖျက်မည်' : 'Remove Station'}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </div>

      {/* Optional Pool Mode Switcher (Timer vs Game) */}
      {isPool && (
        <div
          className={`mt-3 p-1 rounded-xl grid grid-cols-2 gap-1 border ${
            isLight
              ? 'bg-slate-100 border-slate-200'
              : 'bg-black/30 border-white/10'
          }`}
        >
          <button
            type="button"
            onClick={() => station.mode !== 'TIMER' && onTogglePoolMode(station.id)}
            className={`min-h-[36px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              station.mode === 'TIMER'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            {lang === 'my' ? 'အချိန်ဖြင့်' : 'Timer Mode'}
          </button>
          <button
            type="button"
            onClick={() => station.mode !== 'GAME' && onTogglePoolMode(station.id)}
            className={`min-h-[36px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              station.mode === 'GAME'
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            {lang === 'my' ? 'ပွဲရေဖြင့်' : 'Per Game'}
          </button>
        </div>
      )}

      {/* Circular SVG Progress Ring + Monospace Timer Display */}
      <CircularTimerRing
        status={station.status}
        elapsedSeconds={station.elapsedSeconds}
        targetDurationSeconds={station.targetDurationSeconds}
        remainingSeconds={costs.remainingSeconds}
        isOverTarget={costs.isOverTarget}
        mode={isPool ? station.mode : 'TIMER'}
        gamesPlayed={isPool ? station.gamesPlayed : 0}
        poolGameRate={poolGameRate}
        isLight={isLight}
        lang={lang}
        onAddGame={isPool ? () => onAddPoolGame(station.id) : undefined}
      />

      {/* Preset Duration Pills (only in TIMER mode) */}
      <AnimatePresence initial={false}>
        {!isGameMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-wrap items-center justify-center gap-1.5 mb-3"
          >
            {availablePresets.map((preset) => {
              const isSelected =
                station.targetDurationSeconds === preset.durationSeconds;
              return (
                <motion.button
                  key={preset.id}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() =>
                    onSelectPreset(
                      category,
                      station.id,
                      isSelected ? null : preset.durationSeconds,
                    )
                  }
                  className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold border transition-all ${
                    isSelected
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.25)]'
                      : isLight
                        ? 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200/70'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {preset.label}
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info & Cost Summary Strip */}
      <div
        className={`rounded-xl p-3 mb-3 border grid grid-cols-3 gap-2 text-xs ${
          isLight
            ? 'bg-slate-100/80 border-slate-200/80'
            : 'bg-black/30 border-white/10'
        }`}
      >
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
            {lang === 'my' ? 'စတင်ချိန်' : 'Started'}
          </span>
          <span className="font-mono font-semibold tabular-nums text-xs mt-0.5 flex items-center gap-1">
            <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
            {station.startTime ?? '--:--'}
          </span>
        </div>

        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
            {lang === 'my' ? 'စားသောက်ဖိုး' : 'Orders'}
          </span>
          <span className="font-mono font-semibold tabular-nums text-xs mt-0.5 block">
            {costs.orderCost.toLocaleString()} <span className="text-[10px] text-slate-400">MMK</span>
          </span>
        </div>

        <div className="text-right">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
            {lang === 'my' ? 'စုစုပေါင်း' : 'Total'}
          </span>
          <span className="font-mono font-extrabold tabular-nums text-sm text-emerald-400 mt-0.5 block">
            {costs.grandTotal.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Thumb-Friendly Tactile Controls (Start/Pause, Reset, POS Orders, Checkout) */}
      <div className="space-y-2">
        <div className="grid grid-cols-12 gap-2">
          {!isGameMode ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              onClick={() => onToggleTimer(category, station.id, isRunning)}
              className={`col-span-8 min-h-[46px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-colors ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                  : 'bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 shadow-cyan-500/20'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  {lang === 'my' ? 'ခေတ္တရပ်မည်' : 'Pause'}
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  {station.elapsedSeconds > 0
                    ? lang === 'my'
                      ? 'ဆက်မှတ်မည်'
                      : 'Resume'
                    : lang === 'my'
                      ? 'စတင်မည်'
                      : 'Start'}
                </>
              )}
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              onClick={() => onAddPoolGame(station.id)}
              className="col-span-8 min-h-[46px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 shadow-md shadow-cyan-500/20"
            >
              <Trophy className="w-4 h-4" />
              {lang === 'my' ? '+၁ ပွဲတိုးမည်' : '+1 Game'}
            </motion.button>
          )}

          {/* Tactile Reset Button */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            disabled={!canReset}
            onClick={() => onResetTimer(category, station.id)}
            title={lang === 'my' ? 'အချိန်ပြန်ညှိမည်' : 'Reset Timer'}
            className={`col-span-4 min-h-[46px] rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-colors ${
              canReset
                ? isLight
                  ? 'bg-slate-100 hover:bg-rose-50 border-slate-300 text-slate-700 hover:text-rose-600'
                  : 'bg-white/5 hover:bg-rose-500/15 border-white/10 hover:border-rose-500/40 text-slate-200 hover:text-rose-300'
                : 'opacity-40 cursor-not-allowed bg-white/5 border-white/5 text-slate-500'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{lang === 'my' ? 'ပြန်စ' : 'Reset'}</span>
          </motion.button>
        </div>

        {/* Bottom row: Add Food/Drinks + Checkout */}
        <div className="grid grid-cols-2 gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            onClick={() => onOpenOrderModal(category, station)}
            className={`min-h-[44px] rounded-xl font-semibold text-xs flex items-center justify-center gap-2 border transition-colors ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-cyan-400" />
            <span>{lang === 'my' ? 'မှာယူရန်' : 'Orders'}</span>
            {costs.ordersCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-500 text-slate-950">
                {costs.ordersCount}
              </span>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            disabled={!canCheckout}
            onClick={() => onOpenCheckoutModal(category, station)}
            className={`min-h-[44px] rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-all ${
              canCheckout
                ? costs.isOverTarget
                  ? 'bg-rose-500 hover:bg-rose-400 text-white border-rose-400 shadow-lg shadow-rose-500/25'
                  : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40'
                : 'opacity-40 cursor-not-allowed bg-white/5 border-white/5 text-slate-500'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{lang === 'my' ? 'ငွေရှင်းမည်' : 'Checkout'}</span>
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
