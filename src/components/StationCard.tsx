import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Disc,
  Gamepad2,
  Monitor,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { StationCostBreakdown } from '../hooks/useTimer';
import {
  AnyStation,
  Player,
  StationCategory,
  THEME_PALETTES,
  ThemeMode,
  TimerPreset,
} from '../types/timer';
import { formatDurationHMS } from '../utils/storage';
import { CircularTimerRing } from './CircularTimerRing';

export function formatHumanDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0 || h > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(' ');
}

export interface StationCardProps {
  station: AnyStation;
  costs: StationCostBreakdown;
  presets: TimerPreset[];
  poolGameRate: number;
  players?: Player[];
  assignedPlayer?: Player;
  isLight: boolean;
  theme?: ThemeMode;
  lang: 'my' | 'en';
  onToggleTimer: (category: StationCategory, id: number, isRunning: boolean) => void;
  onResetTimer: (category: StationCategory, id: number) => void;
  onSelectPreset: (category: StationCategory, id: number, durationSeconds: number | null) => void;
  onTogglePoolMode: (id: number) => void;
  onAddPoolGame: (id: number) => void;
  onOpenOrderModal: (category: StationCategory, station: AnyStation) => void;
  onOpenCheckoutModal: (category: StationCategory, station: AnyStation) => void;
  onOpenPlayerStartModal?: (category: StationCategory, station: AnyStation) => void;
  onStartPlayerSession?: (
    category: StationCategory,
    stationId: number,
    playerId: string,
    durationSeconds: number,
  ) => { ok: boolean; error?: string };
  onRemoveStation: (category: StationCategory, id: number) => void;
  onStopAlarm?: (category: StationCategory, id: number) => void;
  onSnoozeAlarm?: (category: StationCategory, id: number) => void;
}

export function StationCard({
  station,
  costs,
  presets,
  poolGameRate,
  players = [],
  assignedPlayer,
  isLight,
  theme = 'dark',
  lang,
  onToggleTimer,
  onResetTimer,
  onSelectPreset,
  onTogglePoolMode,
  onAddPoolGame,
  onOpenOrderModal,
  onOpenCheckoutModal,
  onOpenPlayerStartModal,
  onStartPlayerSession,
  onRemoveStation,
  onStopAlarm,
  onSnoozeAlarm,
}: StationCardProps) {
  const category: StationCategory = station.kind === 'game' ? 'ps4' : 'pool';
  const isRunning = station.status === 'RUNNING';
  const isPaused = station.status === 'PAUSED';
  const isPool = station.kind === 'pool';
  const isGameMode = isPool && station.mode === 'GAME';
  const isAlarmRinging = Boolean(station.alarmRinging);
  const isAlertActive = isAlarmRinging || costs.isOverTarget;
  const themePalette = THEME_PALETTES[theme] ?? THEME_PALETTES.dark;

  // Compact inline "Select Player" state for IDLE stations
  const [selectedIdlePlayerId, setSelectedIdlePlayerId] = useState<string>('');
  const [playerPresetChoice, setPlayerPresetChoice] = useState<
    '1h' | '45m' | '30m' | 'all' | 'custom'
  >('1h');
  const [customHH, setCustomHH] = useState<string>('1');
  const [customMM, setCustomMM] = useState<string>('0');
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [cardRefundToast, setCardRefundToast] = useState<string | null>(null);

  const selectedIdlePlayer =
    players.find((p) => p.id === selectedIdlePlayerId) ?? null;

  const isIdleTimerStation =
    !isGameMode && station.status === 'IDLE' && station.elapsedSeconds === 0;

  const handleSelectIdlePlayer = (playerId: string) => {
    setSelectedIdlePlayerId(playerId);
    setPlayerError(null);
    const p = players.find((item) => item.id === playerId);
    if (!p) return;
    if (p.balanceSeconds >= 3600) {
      setPlayerPresetChoice('1h');
      setCustomHH('1');
      setCustomMM('0');
    } else if (p.balanceSeconds >= 2700) {
      setPlayerPresetChoice('45m');
      setCustomHH('0');
      setCustomMM('45');
    } else if (p.balanceSeconds >= 1800) {
      setPlayerPresetChoice('30m');
      setCustomHH('0');
      setCustomMM('30');
    } else {
      setPlayerPresetChoice('all');
      const h = Math.floor(p.balanceSeconds / 3600);
      const m = Math.floor((p.balanceSeconds % 3600) / 60);
      setCustomHH(String(h));
      setCustomMM(String(m));
    }
  };

  const computeSelectedPlayerDurationSeconds = (player: Player): number => {
    if (playerPresetChoice === '1h') return 3600;
    if (playerPresetChoice === '45m') return 2700;
    if (playerPresetChoice === '30m') return 1800;
    if (playerPresetChoice === 'all') return player.balanceSeconds;
    const h = Math.max(0, Math.floor(Number(customHH) || 0));
    const m = Math.max(0, Math.floor(Number(customMM) || 0));
    return h * 3600 + m * 60;
  };

  const handleStartWithSelectedPlayer = () => {
    if (!selectedIdlePlayer || !onStartPlayerSession) return;
    setPlayerError(null);
    if (selectedIdlePlayer.balanceSeconds <= 0) {
      setPlayerError(
        lang === 'my'
          ? `${selectedIdlePlayer.name} တွင် လက်ကျန်အချိန် 00:00:00 ဖြစ်နေပါသည်။`
          : `${selectedIdlePlayer.name} has 00:00:00 available balance.`,
      );
      return;
    }
    const durationSec = computeSelectedPlayerDurationSeconds(selectedIdlePlayer);
    if (durationSec <= 0) {
      setPlayerError(
        lang === 'my'
          ? 'ကျေးဇူးပြု၍ ကစားမည့်အချိန် (HH:MM) ရွေးချယ်ပါ။'
          : 'Please choose a valid session duration.',
      );
      return;
    }
    if (durationSec > selectedIdlePlayer.balanceSeconds) {
      setPlayerError(
        lang === 'my'
          ? `ရွေးချယ်ထားသောအချိန်သည် လက်ကျန် (${formatDurationHMS(selectedIdlePlayer.balanceSeconds)}) ထက် ကျော်လွန်နေပါသည်။`
          : `Exceeds available balance (${formatDurationHMS(selectedIdlePlayer.balanceSeconds)}).`,
      );
      return;
    }
    const res = onStartPlayerSession(
      category,
      station.id,
      selectedIdlePlayer.id,
      durationSec,
    );
    if (!res.ok) {
      setPlayerError(res.error ?? 'Failed to start player session.');
      return;
    }
    setSelectedIdlePlayerId('');
    setPlayerError(null);
  };

  const handleResetOrStopEarly = () => {
    if (
      assignedPlayer &&
      station.sessionAllocatedSeconds &&
      station.sessionAllocatedSeconds > station.elapsedSeconds
    ) {
      const unusedSec = Math.max(
        0,
        station.sessionAllocatedSeconds - station.elapsedSeconds,
      );
      if (unusedSec > 0) {
        const msg = `Returned ${formatHumanDuration(unusedSec)} to ${assignedPlayer.name}'s balance.`;
        setCardRefundToast(msg);
        window.setTimeout(() => {
          setCardRefundToast((prev) => (prev === msg ? null : prev));
        }, 5000);
      }
    }
    onResetTimer(category, station.id);
  };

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
    if (isAlarmRinging) {
      return isLight
        ? 'bg-rose-100/95 border-rose-500 ring-2 ring-rose-500/50 shadow-xl shadow-rose-500/25'
        : 'bg-rose-950/35 border-rose-500 ring-2 ring-rose-500/60 shadow-[0_0_36px_-4px_rgba(244,63,94,0.65)]';
    }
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
      return themePalette.activeCard;
    }
    return themePalette.surfaceCard;
  })();

  const renderStationIcon = () => {
    if (isAlarmRinging) {
      return <BellRing className="w-5 h-5 text-rose-400 animate-bounce" />;
    }
    if (station.kind === 'game') {
      if (station.stationType === 'computer') {
        return <Monitor className={`w-5 h-5 ${themePalette.accentText}`} />;
      }
      if (station.stationType === 'ps5') {
        return <Sparkles className="w-5 h-5 text-emerald-400" />;
      }
      return <Gamepad2 className={`w-5 h-5 ${themePalette.accentText}`} />;
    }
    return <Disc className="w-5 h-5 text-emerald-400" />;
  };

  const statusBadge = (() => {
    if (isAlarmRinging) {
      return {
        label: lang === 'my' ? 'အချိန်ပြည့် မြည်နေဆဲ' : 'ALARM RINGING',
        classes: 'bg-rose-500 text-white border-rose-400 shadow-md shadow-rose-500/30 animate-pulse',
        dot: 'bg-white animate-ping',
      };
    }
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
        classes: themePalette.accentSoftBtn,
        dot: `${themePalette.accentDot} animate-pulse`,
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
        classes: themePalette.accentSoftBtn,
        dot: themePalette.accentDot,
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
        isAlertActive
          ? {
              opacity: 1,
              y: 0,
              scale: isAlarmRinging ? [1, 1.012, 1] : 1,
              boxShadow: [
                '0 0 15px -4px rgba(244,63,94,0.35)',
                '0 0 36px -2px rgba(244,63,94,0.75)',
                '0 0 15px -4px rgba(244,63,94,0.35)',
              ],
            }
          : { opacity: 1, y: 0, scale: 1 }
      }
      exit={{ opacity: 0, scale: 0.96 }}
      transition={
        isAlertActive
          ? {
              boxShadow: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
              scale: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
            }
          : { duration: 0.25 }
      }
      className={`relative rounded-2xl backdrop-blur-md border p-4 sm:p-5 flex flex-col justify-between transition-colors ${cardStateStyle}`}
    >
      {/* Card Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
              isAlarmRinging
                ? 'bg-rose-500/20 border-rose-400/50'
                : isLight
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

      {/* Early Stop / Refund Confirmation Toast on Card */}
      <AnimatePresence initial={false}>
        {cardRefundToast && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="rounded-xl bg-emerald-500/20 border border-emerald-400/50 px-3 py-2 text-xs font-bold text-emerald-300 flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{cardRefundToast}</span>
            </span>
            <button
              type="button"
              onClick={() => setCardRefundToast(null)}
              className="text-emerald-300 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inline Pulsing Alarm Action Banner when Time's Up */}
      <AnimatePresence initial={false}>
        {isAlertActive && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 12 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="rounded-xl bg-rose-500/20 border border-rose-500/50 p-2.5 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-rose-300 flex items-center gap-1.5">
                <BellRing className="w-3.5 h-3.5 animate-bounce text-rose-400" />
                {lang === 'my' ? 'သတ်မှတ်ချိန် ပြည့်သွားပါပြီ!' : "Time's Up!"}
              </span>
              <span className="text-[11px] font-mono tabular-nums font-bold text-rose-200">
                00:00:00
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {onStopAlarm && isAlarmRinging && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onStopAlarm(category, station.id)}
                  className="min-h-[38px] px-3 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-rose-500/30"
                >
                  <BellOff className="w-3.5 h-3.5" />
                  {lang === 'my' ? 'အသံပိတ်မည်' : 'Stop Alarm'}
                </motion.button>
              )}
              {onSnoozeAlarm && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => onSnoozeAlarm(category, station.id)}
                  className={`${
                    onStopAlarm && isAlarmRinging ? '' : 'col-span-2'
                  } min-h-[38px] px-3 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border border-amber-400/40 font-bold text-xs flex items-center justify-center gap-1`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {lang === 'my' ? '+၅ မိနစ် တိုးမည်' : 'Snooze +5m'}
                </motion.button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Optional Pool Mode Switcher (Timer vs Game) */}
      {isPool && (
        <div
          className={`mt-3 p-1 rounded-xl grid grid-cols-2 gap-1 border ${themePalette.surfaceSubtle}`}
        >
          <button
            type="button"
            onClick={() => station.mode !== 'TIMER' && onTogglePoolMode(station.id)}
            className={`min-h-[36px] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              station.mode === 'TIMER'
                ? `${themePalette.accentSolidBtn} shadow-sm`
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

      {/* Active Assigned Regular Player Time Bank Banner OR Compact "Select Player" Selector on Idle Stations */}
      {assignedPlayer ? (
        <div
          className={`mt-2.5 px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs ${themePalette.accentSoftBtn}`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="font-bold truncate">{assignedPlayer.name}</span>
            <span className="text-[10px] opacity-80 font-mono">
              ({lang === 'my' ? 'ကြိုပေးချိန်' : 'Prepaid'})
            </span>
          </div>
          <span className="font-mono tabular-nums font-bold text-[11px] shrink-0">
            {lang === 'my' ? 'လက်ကျန်' : 'Bal'}: {formatDurationHMS(assignedPlayer.balanceSeconds)}
          </span>
        </div>
      ) : (
        isIdleTimerStation && (
          <div className="mt-2.5 space-y-2">
            {/* Compact "Select Player" Dropdown Row */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Users
                  className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${themePalette.accentText}`}
                />
                <select
                  aria-label="Select Player"
                  value={selectedIdlePlayerId}
                  onChange={(e) => handleSelectIdlePlayer(e.target.value)}
                  className={`w-full min-h-[36px] pl-8 pr-3 rounded-xl border text-xs font-bold outline-none transition-colors ${themePalette.surfaceInput}`}
                >
                  <option value="" className="bg-slate-900 text-slate-300">
                    {lang === 'my'
                      ? 'Select Player (ပုံမှန်ကစားသမား ရွေးရန်)'
                      : 'Select Player (Regular Time Bank)'}
                  </option>
                  {players.map((p) => (
                    <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                      {p.name} ({formatDurationHMS(p.balanceSeconds)})
                    </option>
                  ))}
                </select>
              </div>

              {selectedIdlePlayer ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIdlePlayerId('');
                    setPlayerError(null);
                  }}
                  title={lang === 'my' ? 'ရွေးချယ်မှု ပယ်ဖျက်ရန်' : 'Clear selected player'}
                  className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-400 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                onOpenPlayerStartModal && (
                  <button
                    type="button"
                    onClick={() => onOpenPlayerStartModal(category, station)}
                    title={lang === 'my' ? 'Time Bank Modal ဖွင့်ရန်' : 'Open Player Start Modal'}
                    className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center shrink-0 ${themePalette.accentSoftBtn}`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                  </button>
                )
              )}
            </div>

            {/* Expanded Inline Player Session Configurator when a player is selected */}
            <AnimatePresence initial={false}>
              {selectedIdlePlayer && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className={`rounded-xl border p-3 space-y-2.5 overflow-hidden ${themePalette.surfaceSubtle}`}
                >
                  {/* Selected Player Name & Available Balance */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <UserCheck className={`w-3.5 h-3.5 shrink-0 ${themePalette.accentText}`} />
                      <span className="font-extrabold truncate">{selectedIdlePlayer.name}</span>
                    </div>
                    <span
                      className={`font-mono tabular-nums font-extrabold text-xs shrink-0 ${
                        selectedIdlePlayer.balanceSeconds > 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {lang === 'my' ? 'လက်ကျန်' : 'Bal'}:{' '}
                      {formatDurationHMS(selectedIdlePlayer.balanceSeconds)}
                    </span>
                  </div>

                  {/* Session Duration Quick Presets: 1h, 45m, 30m, All Balance, Custom HH:MM */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: '1h', label: '1h', sec: 3600, h: 1, m: 0 },
                        { id: '45m', label: '45m', sec: 2700, h: 0, m: 45 },
                        { id: '30m', label: '30m', sec: 1800, h: 0, m: 30 },
                      ] as const
                    ).map((chip) => {
                      const disabled = chip.sec > selectedIdlePlayer.balanceSeconds;
                      const isSelected = playerPresetChoice === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            setPlayerPresetChoice(chip.id);
                            setCustomHH(String(chip.h));
                            setCustomMM(String(chip.m));
                            setPlayerError(null);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                            disabled
                              ? 'opacity-35 cursor-not-allowed bg-white/5 border-white/5 text-slate-500'
                              : isSelected
                                ? themePalette.accentSolidBtn
                                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      disabled={selectedIdlePlayer.balanceSeconds <= 0}
                      onClick={() => {
                        setPlayerPresetChoice('all');
                        const h = Math.floor(selectedIdlePlayer.balanceSeconds / 3600);
                        const m = Math.floor((selectedIdlePlayer.balanceSeconds % 3600) / 60);
                        setCustomHH(String(h));
                        setCustomMM(String(m));
                        setPlayerError(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                        playerPresetChoice === 'all'
                          ? themePalette.accentSolidBtn
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      All Balance
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPlayerPresetChoice('custom');
                        setPlayerError(null);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                        playerPresetChoice === 'custom'
                          ? themePalette.accentSolidBtn
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      HH:MM
                    </button>
                  </div>

                  {/* Custom HH:MM numeric inputs */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-slate-400">HH</span>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={customHH}
                        onChange={(e) => {
                          setPlayerPresetChoice('custom');
                          setCustomHH(e.target.value);
                          setPlayerError(null);
                        }}
                        className={`w-full min-h-[34px] px-2.5 rounded-lg border font-mono tabular-nums text-xs outline-none ${themePalette.surfaceInput}`}
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-slate-400">MM</span>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={customMM}
                        onChange={(e) => {
                          setPlayerPresetChoice('custom');
                          setCustomMM(e.target.value);
                          setPlayerError(null);
                        }}
                        className={`w-full min-h-[34px] px-2.5 rounded-lg border font-mono tabular-nums text-xs outline-none ${themePalette.surfaceInput}`}
                      />
                    </div>
                  </div>

                  {playerError && (
                    <div className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-[11px] font-bold text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                      <span>{playerError}</span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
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
        theme={theme}
        lang={lang}
        onAddGame={isPool ? () => onAddPoolGame(station.id) : undefined}
      />

      {/* Preset Duration Pills (only in TIMER mode when no idle player override is open) */}
      <AnimatePresence initial={false}>
        {!isGameMode && !selectedIdlePlayer && (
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
                      ? themePalette.accentSoftActive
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
        className={`rounded-xl p-3 mb-3 border grid grid-cols-3 gap-2 text-xs ${themePalette.surfaceSubtle}`}
      >
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
            {lang === 'my' ? 'စတင်ချိန်' : 'Started'}
          </span>
          <span className="font-mono font-semibold tabular-nums text-xs mt-0.5 flex items-center gap-1">
            <Clock className={`w-3 h-3 shrink-0 ${themePalette.accentText}`} />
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
              onClick={() => {
                if (isIdleTimerStation && selectedIdlePlayer && onStartPlayerSession) {
                  handleStartWithSelectedPlayer();
                  return;
                }
                onToggleTimer(category, station.id, isRunning);
              }}
              className={`col-span-8 min-h-[46px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-colors ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                  : themePalette.accentGradientBtn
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
                  {isIdleTimerStation && selectedIdlePlayer
                    ? lang === 'my'
                      ? `${selectedIdlePlayer.name} ဖြင့် စတင်မည်`
                      : `Start (${selectedIdlePlayer.name})`
                    : station.elapsedSeconds > 0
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
              className={`col-span-8 min-h-[46px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md ${themePalette.accentGradientBtn}`}
            >
              <Trophy className="w-4 h-4" />
              {lang === 'my' ? '+၁ ပွဲတိုးမည်' : '+1 Game'}
            </motion.button>
          )}

          {/* Tactile Reset / Stop Early Button */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            disabled={!canReset}
            onClick={handleResetOrStopEarly}
            title={
              assignedPlayer
                ? lang === 'my'
                  ? 'စောရပ်နား၍ ပိုချိန်ပြန်အမ်းမည်'
                  : 'Stop Early & Refund Unused Time'
                : lang === 'my'
                  ? 'အချိန်ပြန်ညှိမည်'
                  : 'Reset Timer'
            }
            className={`col-span-4 min-h-[46px] rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 border transition-colors ${
              canReset
                ? isLight
                  ? 'bg-slate-100 hover:bg-rose-50 border-slate-300 text-slate-700 hover:text-rose-600'
                  : 'bg-white/5 hover:bg-rose-500/15 border-white/10 hover:border-rose-500/40 text-slate-200 hover:text-rose-300'
                : 'opacity-40 cursor-not-allowed bg-white/5 border-white/5 text-slate-500'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              {assignedPlayer
                ? lang === 'my'
                  ? 'ရပ်/ပြန်အမ်း'
                  : 'Stop/Refund'
                : lang === 'my'
                  ? 'ပြန်စ'
                  : 'Reset'}
            </span>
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
            <ShoppingBag className={`w-4 h-4 ${themePalette.accentText}`} />
            <span>{lang === 'my' ? 'မှာယူရန်' : 'Orders'}</span>
            {costs.ordersCount > 0 && (
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${themePalette.accentSolidBtn}`}>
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
