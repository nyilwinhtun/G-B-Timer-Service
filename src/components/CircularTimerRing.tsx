import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, BellRing, Clock, Flame, Trophy } from 'lucide-react';
import { PoolMode, StationStatus, THEME_PALETTES, ThemeMode } from '../types/timer';
import { formatDurationHMS } from '../utils/storage';

export type RingAccentState = 'idle' | 'active' | 'warning' | 'danger';

export interface CircularTimerRingProps {
  status: StationStatus;
  elapsedSeconds: number;
  targetDurationSeconds: number | null;
  remainingSeconds: number | null;
  isOverTarget: boolean;
  mode?: PoolMode;
  gamesPlayed?: number;
  poolGameRate?: number;
  isLight: boolean;
  theme?: ThemeMode;
  lang: 'my' | 'en';
  onAddGame?: () => void;
}

const STATIC_ACCENT_CONFIG: Record<
  Exclude<RingAccentState, 'active'>,
  {
    stroke: string;
    glowColor: string;
    textClass: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  idle: {
    stroke: '#64748b',
    glowColor: 'rgba(100, 116, 139, 0.15)',
    textClass: 'text-slate-400',
    badgeBg: 'bg-slate-500/10 border-slate-500/20',
    badgeText: 'text-slate-400',
  },
  warning: {
    stroke: '#f59e0b', // Amber-500
    glowColor: 'rgba(245, 158, 11, 0.45)',
    textClass: 'text-amber-400',
    badgeBg: 'bg-amber-500/15 border-amber-400/30',
    badgeText: 'text-amber-300',
  },
  danger: {
    stroke: '#f43f5e', // Rose-500
    glowColor: 'rgba(244, 63, 94, 0.55)',
    textClass: 'text-rose-400',
    badgeBg: 'bg-rose-500/20 border-rose-500/40',
    badgeText: 'text-rose-300',
  },
};

export function CircularTimerRing({
  status,
  elapsedSeconds,
  targetDurationSeconds,
  remainingSeconds,
  isOverTarget,
  mode = 'TIMER',
  gamesPlayed = 0,
  poolGameRate = 1500,
  isLight,
  theme = 'dark',
  lang,
  onAddGame,
}: CircularTimerRingProps) {
  const isRunning = status === 'RUNNING';
  const isPaused = status === 'PAUSED';
  const hasTarget = targetDurationSeconds !== null && targetDurationSeconds > 0;
  const themePalette = THEME_PALETTES[theme] ?? THEME_PALETTES.dark;

  // Determine warning threshold: remaining <= 20% of target OR <= 5 minutes (300s)
  const isLowTime =
    hasTarget &&
    remainingSeconds !== null &&
    remainingSeconds > 0 &&
    (remainingSeconds <= 300 || remainingSeconds / targetDurationSeconds <= 0.2);

  let accentState: RingAccentState = 'idle';
  if (isOverTarget) {
    accentState = 'danger';
  } else if (isPaused || isLowTime) {
    accentState = 'warning';
  } else if (isRunning || (mode === 'GAME' && gamesPlayed > 0)) {
    accentState = 'active';
  }

  const palette =
    accentState === 'active'
      ? {
          stroke: themePalette.ringStroke,
          glowColor: themePalette.ringGlow,
          textClass: themePalette.accentText,
          badgeBg: themePalette.accentSoftBtn,
          badgeText: themePalette.accentTextStrong,
        }
      : STATIC_ACCENT_CONFIG[accentState];

  // Progress calculation:
  // - If target preset is active: fills from 0 -> 100% as elapsed approaches target (or drains if preferred, filling up to 100% clearly shows completion)
  // - If open-ended count-up: loops smoothly every 60 minutes (3600s) with a minimum visible arc when running
  const progressRatio = (() => {
    if (mode === 'GAME') {
      return gamesPlayed > 0 ? Math.min(1, (gamesPlayed % 10) / 10 || 1) : 0;
    }
    if (hasTarget) {
      return Math.min(1, Math.max(0, elapsedSeconds / targetDurationSeconds));
    }
    if (elapsedSeconds === 0 && !isRunning) return 0;
    const hourCycle = (elapsedSeconds % 3600) / 3600;
    return Math.max(0.06, hourCycle);
  })();

  const size = 196;
  const strokeWidth = 8;
  const center = size / 2;
  const radius = center - strokeWidth - 6;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const primaryTimeString =
    hasTarget && remainingSeconds !== null && !isOverTarget
      ? formatDurationHMS(remainingSeconds)
      : formatDurationHMS(elapsedSeconds);

  return (
    <div className="relative flex flex-col items-center justify-center py-2 select-none">
      {/* Pulse/Shake wrapper when timer finishes (isOverTarget) */}
      <motion.div
        animate={
          isOverTarget
            ? {
                x: [0, -5, 5, -4, 4, 0],
                scale: [1, 1.03, 1],
              }
            : { x: 0, scale: 1 }
        }
        transition={
          isOverTarget
            ? {
                duration: 0.65,
                repeat: Infinity,
                repeatDelay: 1.8,
                ease: 'easeInOut',
              }
            : { duration: 0.25 }
        }
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        {/* Subtle breathing glow effect while running; pauses smoothly when paused */}
        <motion.div
          className="absolute inset-3 rounded-full pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${palette.glowColor} 0%, transparent 70%)`,
            filter: 'blur(12px)',
          }}
          animate={
            isRunning
              ? {
                  opacity: [0.35, 0.85, 0.35],
                  scale: [0.96, 1.05, 0.96],
                }
              : isPaused
                ? {
                    opacity: 0.28,
                    scale: 0.98,
                  }
                : {
                    opacity: 0.08,
                    scale: 0.94,
                  }
          }
          transition={
            isRunning
              ? {
                  duration: 2.8,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
              : {
                  duration: 0.45,
                  ease: 'easeOut',
                }
          }
        />

        {/* SVG Circular Progress Ring */}
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="transform -rotate-90 overflow-visible"
        >
          {/* Background Track Circle */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke={isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.07)'}
            strokeWidth={strokeWidth}
          />

          {/* Subtle tick marks ring */}
          <circle
            cx={center}
            cy={center}
            r={radius - 10}
            fill="transparent"
            stroke={isLight ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.04)'}
            strokeWidth={1.5}
            strokeDasharray="2 8"
          />

          {/* Animated Progress Arc */}
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="transparent"
            stroke={palette.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={false}
            animate={{
              strokeDashoffset,
              stroke: palette.stroke,
            }}
            transition={{
              strokeDashoffset: { duration: 0.45, ease: 'easeOut' },
              stroke: { duration: 0.3 },
            }}
            style={{
              filter:
                isRunning || isOverTarget
                  ? `drop-shadow(0 0 8px ${palette.glowColor})`
                  : 'none',
            }}
          />
        </svg>

        {/* Center Readout with AnimatePresence mode switching */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <AnimatePresence mode="wait" initial={false}>
            {mode === 'GAME' ? (
              <motion.div
                key="game-mode"
                initial={{ opacity: 0, scale: 0.9, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-center"
              >
                <span className={`text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 ${themePalette.accentText}`}>
                  <Trophy className="w-3.5 h-3.5" />
                  {lang === 'my' ? 'ပွဲရေ' : 'Games'}
                </span>
                <div
                  className={`text-4xl font-mono font-extrabold tabular-nums tracking-tight my-0.5 ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {gamesPlayed}
                </div>
                <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                  {poolGameRate.toLocaleString()} MMK / {lang === 'my' ? 'ပွဲ' : 'game'}
                </span>
                {onAddGame && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={onAddGame}
                    className={`mt-2 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${themePalette.accentSoftBtn}`}
                  >
                    +1 {lang === 'my' ? 'ပွဲတိုးမည်' : 'Add Game'}
                  </motion.button>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="timer-mode"
                initial={{ opacity: 0, scale: 0.9, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-center"
              >
                {/* Top Sub-label */}
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1">
                  {isOverTarget ? (
                    <span className="flex items-center gap-1 text-rose-400 font-bold">
                      <BellRing className="w-3 h-3 animate-bounce" />
                      {lang === 'my' ? 'အချိန်ပြည့်ပြီ' : 'TIME UP'}
                    </span>
                  ) : isLowTime ? (
                    <span className="flex items-center gap-1 text-amber-400 font-bold">
                      <AlertTriangle className="w-3 h-3" />
                      {lang === 'my' ? 'အချိန်နီးပြီ' : 'LOW TIME'}
                    </span>
                  ) : hasTarget ? (
                    <span className={`flex items-center gap-1 ${themePalette.accentText}`}>
                      <Flame className="w-3 h-3" />
                      {lang === 'my' ? 'လက်ကျန်ချိန်' : 'REMAINING'}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {lang === 'my' ? 'ကြာချိန်' : 'ELAPSED'}
                    </span>
                  )}
                </div>

                {/* Main Monospace Tabular-Nums Timer Display */}
                <div
                  className={`text-2xl sm:text-[26px] font-mono font-extrabold tabular-nums tracking-tight leading-none ${
                    isOverTarget
                      ? 'text-rose-400'
                      : isLowTime || isPaused
                        ? 'text-amber-400'
                        : isRunning
                          ? themePalette.ringRunningText
                          : isLight
                            ? 'text-slate-700'
                            : 'text-slate-300'
                  }`}
                >
                  {primaryTimeString}
                </div>

                {/* Secondary elapsed/target indicator */}
                {hasTarget ? (
                  <div className="mt-1.5 text-[11px] font-mono tabular-nums text-slate-400">
                    {isOverTarget ? (
                      <span className="text-rose-300/90">
                        +{formatDurationHMS(elapsedSeconds - (targetDurationSeconds ?? 0))}
                      </span>
                    ) : (
                      <span>
                        {formatDurationHMS(elapsedSeconds)} /{' '}
                        {formatDurationHMS(targetDurationSeconds ?? 0)}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="mt-1.5 text-[11px] font-medium text-slate-400">
                    {isRunning
                      ? lang === 'my'
                        ? 'မှတ်နေသည်'
                        : 'Running'
                      : isPaused
                        ? lang === 'my'
                          ? 'ခေတ္တရပ်ထားသည်'
                          : 'Paused'
                        : lang === 'my'
                          ? 'အသင့်ရှိသည်'
                          : 'Ready'}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
