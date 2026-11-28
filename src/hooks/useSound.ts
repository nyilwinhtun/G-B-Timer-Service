import { useCallback, useEffect, useRef, useState } from 'react';
import { AlarmTone } from '../types/timer';

export type SoundKind = 'start' | 'pause' | 'complete' | 'checkout' | 'click';

export const ALARM_VIBRATION_PATTERN: number[] = [400, 200, 400, 200, 400];

export interface UseSoundOptions {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  volume?: number;
  alarmTone?: AlarmTone;
  onToggleSound?: (enabled: boolean) => void;
  onToggleVibration?: (enabled: boolean) => void;
  onChangeAlarmTone?: (tone: AlarmTone) => void;
}

export interface UseSoundReturn {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  alarmTone: AlarmTone;
  isVibrationSupported: boolean;
  isAlarmPlaying: boolean;
  unlockAudio: () => void;
  toggleSound: () => void;
  toggleVibration: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setVibrationEnabled: (enabled: boolean) => void;
  setAlarmTone: (tone: AlarmTone) => void;
  playTone: (kind?: SoundKind) => void;
  playAlarmTone: (toneOverride?: AlarmTone, forcePlay?: boolean) => void;
  startContinuousAlarm: (toneOverride?: AlarmTone) => void;
  stopContinuousAlarm: () => void;
  testAlarm: (toneOverride?: AlarmTone) => void;
  vibrate: (pattern?: number | number[]) => boolean;
  triggerAlert: (kind?: SoundKind) => void;
}

export function useSound(options: UseSoundOptions): UseSoundReturn {
  const {
    soundEnabled,
    vibrationEnabled,
    volume = 0.75,
    alarmTone = 'classic',
    onToggleSound,
    onToggleVibration,
    onChangeAlarmTone,
  } = options;

  const audioCtxRef = useRef<AudioContext | null>(null);
  const isUnlockedRef = useRef<boolean>(false);
  const alarmIntervalRef = useRef<number | null>(null);
  const activeOscillatorsRef = useRef<OscillatorNode[]>([]);
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);

  // Keep latest reactive settings in refs so running alarm loop respects live setting toggles
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const vibrationEnabledRef = useRef(vibrationEnabled);
  vibrationEnabledRef.current = vibrationEnabled;
  const alarmToneRef = useRef<AlarmTone>(alarmTone);
  alarmToneRef.current = alarmTone;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  const isVibrationSupported =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  const getAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => undefined);
    }
    return audioCtxRef.current;
  }, []);

  /**
   * Unlocks Web Audio API on mobile browsers (iOS Safari / Android Chrome)
   * by resuming AudioContext and playing a silent 1-frame buffer inside a user gesture.
   */
  const unlockAudio = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }

    if (!isUnlockedRef.current) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        isUnlockedRef.current = true;
      } catch {
        // Ignore if context is not ready yet
      }
    }
  }, [getAudioContext]);

  // Automatically unlock audio on first user tap/click anywhere in the document
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleGesture = () => {
      unlockAudio();
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('touchstart', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, [unlockAudio]);

  const stopActiveOscillators = useCallback(() => {
    const list = activeOscillatorsRef.current;
    activeOscillatorsRef.current = [];
    list.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Already stopped
      }
    });
  }, []);

  const scheduleNote = useCallback(
    (
      ctx: AudioContext,
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'sine',
      gainMultiplier = 0.4,
    ) => {
      const safeVol = Math.max(0.01, Math.min(1, volumeRef.current));
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);

      const peakGain = Math.max(0.02, safeVol * gainMultiplier);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      activeOscillatorsRef.current.push(osc);
      osc.onended = () => {
        activeOscillatorsRef.current = activeOscillatorsRef.current.filter((item) => item !== osc);
      };

      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration);
    },
    [],
  );

  /**
   * Plays a single cycle of one of the 3 synthesized Web Audio API alarm tones:
   * - 'classic': Classic Beep (crisp quartz alarm triple-pulse)
   * - 'digital': Digital Alarm (fast alternating high-tech double-chirp)
   * - 'chime': Soft Chime (warm harmonic major-9th bell arpeggio)
   */
  const playAlarmTone = useCallback(
    (toneOverride?: AlarmTone, forcePlay = false) => {
      unlockAudio();
      if (!forcePlay && !soundEnabledRef.current) return;
      const ctx = getAudioContext();
      if (!ctx) return;

      const selectedTone = toneOverride ?? alarmToneRef.current;

      if (selectedTone === 'classic') {
        // Classic Beep: 3 sharp square-wave alarm pulses followed by a higher accent
        scheduleNote(ctx, 880, 0, 0.14, 'square', 0.38); // A5
        scheduleNote(ctx, 880, 0.18, 0.14, 'square', 0.38); // A5
        scheduleNote(ctx, 880, 0.36, 0.14, 'square', 0.38); // A5
        scheduleNote(ctx, 1174.66, 0.56, 0.28, 'square', 0.42); // D6
      } else if (selectedTone === 'digital') {
        // Digital Alarm: Rapid 4-beep electronic cadence repeated twice
        const pairs = [0, 0.48];
        pairs.forEach((base) => {
          scheduleNote(ctx, 1046.5, base + 0.0, 0.08, 'sawtooth', 0.34); // C6
          scheduleNote(ctx, 1318.51, base + 0.1, 0.08, 'sawtooth', 0.34); // E6
          scheduleNote(ctx, 1046.5, base + 0.2, 0.08, 'sawtooth', 0.34); // C6
          scheduleNote(ctx, 1567.98, base + 0.3, 0.12, 'sawtooth', 0.38); // G6
        });
      } else {
        // Soft Chime: Warm resonant bell chord arpeggio (C5 -> E5 -> G5 -> B5 -> D6)
        scheduleNote(ctx, 523.25, 0.0, 0.45, 'sine', 0.45); // C5
        scheduleNote(ctx, 659.25, 0.12, 0.45, 'triangle', 0.4); // E5
        scheduleNote(ctx, 783.99, 0.24, 0.5, 'sine', 0.42); // G5
        scheduleNote(ctx, 987.77, 0.36, 0.55, 'triangle', 0.38); // B5
        scheduleNote(ctx, 1174.66, 0.48, 0.7, 'sine', 0.45); // D6
      }
    },
    [getAudioContext, scheduleNote, unlockAudio],
  );

  const playTone = useCallback(
    (kind: SoundKind = 'complete') => {
      unlockAudio();
      if (!soundEnabledRef.current) return;
      const ctx = getAudioContext();
      if (!ctx) return;

      switch (kind) {
        case 'start':
          scheduleNote(ctx, 587.33, 0, 0.1, 'triangle', 0.35); // D5
          scheduleNote(ctx, 880, 0.11, 0.14, 'triangle', 0.35); // A5
          break;
        case 'pause':
          scheduleNote(ctx, 659.25, 0, 0.1, 'sine', 0.35); // E5
          scheduleNote(ctx, 440, 0.11, 0.14, 'sine', 0.35); // A4
          break;
        case 'checkout':
          scheduleNote(ctx, 523.25, 0, 0.09, 'triangle', 0.35); // C5
          scheduleNote(ctx, 659.25, 0.1, 0.09, 'triangle', 0.35); // E5
          scheduleNote(ctx, 783.99, 0.2, 0.16, 'triangle', 0.38); // G5
          break;
        case 'click':
          scheduleNote(ctx, 700, 0, 0.05, 'sine', 0.25);
          break;
        case 'complete':
        default:
          playAlarmTone();
          break;
      }
    },
    [getAudioContext, playAlarmTone, scheduleNote, unlockAudio],
  );

  const vibrate = useCallback(
    (pattern: number | number[] = ALARM_VIBRATION_PATTERN): boolean => {
      if (!vibrationEnabledRef.current || !isVibrationSupported) return false;
      try {
        return navigator.vibrate(pattern);
      } catch {
        return false;
      }
    },
    [isVibrationSupported],
  );

  const stopContinuousAlarm = useCallback(() => {
    if (alarmIntervalRef.current !== null) {
      window.clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    stopActiveOscillators();
    if (isVibrationSupported) {
      try {
        navigator.vibrate(0);
      } catch {
        // Ignore
      }
    }
    setIsAlarmPlaying(false);
  }, [isVibrationSupported, stopActiveOscillators]);

  const startContinuousAlarm = useCallback(
    (toneOverride?: AlarmTone) => {
      unlockAudio();
      // Clear any existing interval before starting a fresh loop
      if (alarmIntervalRef.current !== null) {
        window.clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }

      const fireCycle = () => {
        if (soundEnabledRef.current) {
          playAlarmTone(toneOverride);
        }
        if (vibrationEnabledRef.current && isVibrationSupported) {
          try {
            navigator.vibrate(ALARM_VIBRATION_PATTERN);
          } catch {
            // Ignore vibration errors on unsupported desktop browsers
          }
        }
      };

      setIsAlarmPlaying(true);
      fireCycle();
      alarmIntervalRef.current = window.setInterval(fireCycle, 1650);
    },
    [isVibrationSupported, playAlarmTone, unlockAudio],
  );

  const testAlarm = useCallback(
    (toneOverride?: AlarmTone) => {
      unlockAudio();
      stopActiveOscillators();
      playAlarmTone(toneOverride, true);
      if (vibrationEnabledRef.current && isVibrationSupported) {
        try {
          navigator.vibrate(ALARM_VIBRATION_PATTERN);
        } catch {
          // Ignore
        }
      }
    },
    [isVibrationSupported, playAlarmTone, stopActiveOscillators, unlockAudio],
  );

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (alarmIntervalRef.current !== null) {
        window.clearInterval(alarmIntervalRef.current);
      }
    };
  }, []);

  const triggerAlert = useCallback(
    (kind: SoundKind = 'complete') => {
      unlockAudio();
      playTone(kind);
      if (kind === 'complete') {
        vibrate(ALARM_VIBRATION_PATTERN);
      } else if (kind === 'checkout') {
        vibrate([120, 60, 160]);
      } else if (kind === 'start' || kind === 'pause') {
        vibrate(70);
      } else {
        vibrate(40);
      }
    },
    [playTone, unlockAudio, vibrate],
  );

  const setSoundEnabled = useCallback(
    (enabled: boolean) => {
      onToggleSound?.(enabled);
      if (!enabled) {
        stopActiveOscillators();
      }
    },
    [onToggleSound, stopActiveOscillators],
  );

  const setVibrationEnabled = useCallback(
    (enabled: boolean) => {
      onToggleVibration?.(enabled);
      if (!enabled && isVibrationSupported) {
        try {
          navigator.vibrate(0);
        } catch {
          // Ignore
        }
      }
    },
    [isVibrationSupported, onToggleVibration],
  );

  const setAlarmTone = useCallback(
    (tone: AlarmTone) => {
      onChangeAlarmTone?.(tone);
    },
    [onChangeAlarmTone],
  );

  const toggleSound = useCallback(() => {
    const next = !soundEnabled;
    onToggleSound?.(next);
    if (!next) {
      stopActiveOscillators();
    }
  }, [onToggleSound, soundEnabled, stopActiveOscillators]);

  const toggleVibration = useCallback(() => {
    const next = !vibrationEnabled;
    onToggleVibration?.(next);
    if (!next && isVibrationSupported) {
      try {
        navigator.vibrate(0);
      } catch {
        // Ignore
      }
    }
  }, [isVibrationSupported, onToggleVibration, vibrationEnabled]);

  return {
    soundEnabled,
    vibrationEnabled,
    alarmTone,
    isVibrationSupported,
    isAlarmPlaying,
    unlockAudio,
    toggleSound,
    toggleVibration,
    setSoundEnabled,
    setVibrationEnabled,
    setAlarmTone,
    playTone,
    playAlarmTone,
    startContinuousAlarm,
    stopContinuousAlarm,
    testAlarm,
    vibrate,
    triggerAlert,
  };
}
