import { useCallback, useEffect, useRef, useState } from 'react';
import { AlarmTone } from '../types/timer';

export type SoundKind = 'start' | 'pause' | 'complete' | 'checkout' | 'click';

export const ALARM_VIBRATION_PATTERN: number[] = [350, 150, 350, 150, 350];
const ALARM_LOOP_INTERVAL_MS = 1200;
const ALARM_SAFETY_AUTO_STOP_MS = 3 * 60 * 1000; // 3 minutes safety auto-stop

export const BUTTON_SOUND_STORAGE_KEY = 'gbt_button_sound_v1';
export const BUTTON_VIBRATION_STORAGE_KEY = 'gbt_button_vibration_v1';

function readStoredBoolean(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return fallback;
  } catch {
    return fallback;
  }
}

function writeStoredBoolean(key: string, value: boolean): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage errors
  }
}

export interface UseSoundOptions {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  uiSoundEnabled?: boolean;
  uiVibrationEnabled?: boolean;
  buttonSoundEnabled?: boolean;
  buttonVibrationEnabled?: boolean;
  volume?: number;
  alarmTone?: AlarmTone;
  onToggleSound?: (enabled: boolean) => void;
  onToggleVibration?: (enabled: boolean) => void;
  onToggleUiSound?: (enabled: boolean) => void;
  onToggleUiVibration?: (enabled: boolean) => void;
  onToggleButtonSound?: (enabled: boolean) => void;
  onToggleButtonVibration?: (enabled: boolean) => void;
  onChangeAlarmTone?: (tone: AlarmTone) => void;
  onSafetyAutoStop?: () => void;
}

export interface UseSoundReturn {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  uiSoundEnabled: boolean;
  uiVibrationEnabled: boolean;
  buttonSoundEnabled: boolean;
  buttonVibrationEnabled: boolean;
  alarmTone: AlarmTone;
  isVibrationSupported: boolean;
  isAlarmPlaying: boolean;
  unlockAudio: () => void;
  toggleSound: () => void;
  toggleVibration: () => void;
  toggleUiSound: () => void;
  toggleUiVibration: () => void;
  toggleButtonSound: () => void;
  toggleButtonVibration: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setVibrationEnabled: (enabled: boolean) => void;
  setUiSoundEnabled: (enabled: boolean) => void;
  setUiVibrationEnabled: (enabled: boolean) => void;
  setButtonSoundEnabled: (enabled: boolean) => void;
  setButtonVibrationEnabled: (enabled: boolean) => void;
  setAlarmTone: (tone: AlarmTone) => void;
  playUiClick: () => void;
  triggerUiVibrate: (pattern?: number | number[]) => boolean;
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
    uiSoundEnabled: uiSoundProp,
    uiVibrationEnabled: uiVibrationProp,
    buttonSoundEnabled: buttonSoundProp,
    buttonVibrationEnabled: buttonVibrationProp,
    volume = 1.0,
    alarmTone = 'classic',
    onToggleSound,
    onToggleVibration,
    onToggleUiSound,
    onToggleUiVibration,
    onToggleButtonSound,
    onToggleButtonVibration,
    onChangeAlarmTone,
    onSafetyAutoStop,
  } = options;

  const [storedButtonSound, setStoredButtonSound] = useState<boolean>(() =>
    readStoredBoolean(BUTTON_SOUND_STORAGE_KEY, false),
  );
  const [storedButtonVibration, setStoredButtonVibration] = useState<boolean>(() =>
    readStoredBoolean(BUTTON_VIBRATION_STORAGE_KEY, false),
  );

  const uiSoundEnabled = uiSoundProp ?? buttonSoundProp ?? storedButtonSound;
  const uiVibrationEnabled =
    uiVibrationProp ?? buttonVibrationProp ?? storedButtonVibration;
  const buttonSoundEnabled = uiSoundEnabled;
  const buttonVibrationEnabled = uiVibrationEnabled;

  useEffect(() => {
    writeStoredBoolean(BUTTON_SOUND_STORAGE_KEY, uiSoundEnabled);
  }, [uiSoundEnabled]);

  useEffect(() => {
    writeStoredBoolean(BUTTON_VIBRATION_STORAGE_KEY, uiVibrationEnabled);
  }, [uiVibrationEnabled]);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const isUnlockedRef = useRef<boolean>(false);
  const alarmIntervalRef = useRef<number | null>(null);
  const safetyTimeoutRef = useRef<number | null>(null);
  const activeOscillatorsRef = useRef<OscillatorNode[]>([]);
  const [isAlarmPlaying, setIsAlarmPlaying] = useState(false);

  // Keep latest reactive settings in refs so running alarm loop respects live setting toggles
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const vibrationEnabledRef = useRef(vibrationEnabled);
  vibrationEnabledRef.current = vibrationEnabled;
  const buttonSoundEnabledRef = useRef(buttonSoundEnabled);
  buttonSoundEnabledRef.current = buttonSoundEnabled;
  const buttonVibrationEnabledRef = useRef(buttonVibrationEnabled);
  buttonVibrationEnabledRef.current = buttonVibrationEnabled;
  const alarmToneRef = useRef<AlarmTone>(alarmTone);
  alarmToneRef.current = alarmTone;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const onSafetyAutoStopRef = useRef(onSafetyAutoStop);
  onSafetyAutoStopRef.current = onSafetyAutoStop;

  const isVibrationSupported =
    typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  const getAudioChain = useCallback((): {
    ctx: AudioContext;
    output: AudioNode;
  } | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      // Build punchy, high-clarity loudness chain:
      // Oscillators -> per-note Gain -> DynamicsCompressorNode -> Master GainNode -> destination
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-22, ctx.currentTime);
      compressor.knee.setValueAtTime(6, ctx.currentTime);
      compressor.ratio.setValueAtTime(12, ctx.currentTime);
      compressor.attack.setValueAtTime(0.002, ctx.currentTime);
      compressor.release.setValueAtTime(0.08, ctx.currentTime);

      const masterGain = ctx.createGain();
      const safeVol = Math.max(0.01, Math.min(1, volumeRef.current));
      masterGain.gain.setValueAtTime(safeVol * 1.35, ctx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      compressorRef.current = compressor;
      masterGainRef.current = masterGain;
    }

    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }

    if (masterGainRef.current) {
      const safeVol = Math.max(0.01, Math.min(1, volumeRef.current));
      masterGainRef.current.gain.setValueAtTime(safeVol * 1.35, ctx.currentTime);
    }

    return {
      ctx,
      output: compressorRef.current ?? ctx.destination,
    };
  }, []);

  // Live-update masterGain whenever volume slider changes in Settings
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const masterGain = masterGainRef.current;
    if (ctx && masterGain) {
      const safeVol = Math.max(0.01, Math.min(1, volume));
      masterGain.gain.setValueAtTime(safeVol * 1.35, ctx.currentTime);
    }
  }, [volume]);

  /**
   * Unlocks Web Audio API on mobile browsers (iOS Safari / Android Chrome)
   * by resuming AudioContext and playing a silent 1-frame buffer inside a user gesture.
   */
  const unlockAudio = useCallback(() => {
    const chain = getAudioChain();
    if (!chain) return;
    const { ctx } = chain;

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
  }, [getAudioChain]);

  // Automatically unlock audio on first user tap/click anywhere in the document when sound is enabled
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleGesture = () => {
      if (isUnlockedRef.current) return;
      if (!soundEnabledRef.current && !buttonSoundEnabledRef.current) return;
      unlockAudio();
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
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
      output: AudioNode,
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'square',
      gainMultiplier = 0.85,
    ) => {
      const safeVol = Math.max(0.01, Math.min(1, volumeRef.current));
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);

      const peakGain = Math.max(0.02, safeVol * gainMultiplier);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.linearRampToValueAtTime(peakGain, now + startOffset + 0.008);
      gain.gain.setValueAtTime(peakGain, now + startOffset + Math.max(0.01, duration - 0.015));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(output);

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
   * Schedules a punchy dual-tone layered beep (square + sawtooth simultaneously)
   * routed through the DynamicsCompressorNode so phone speakers cut through a noisy shop.
   */
  const scheduleDualAlarmPulse = useCallback(
    (
      ctx: AudioContext,
      output: AudioNode,
      primaryFreq: number,
      secondaryFreq: number,
      startOffset: number,
      duration: number,
      primaryWave: OscillatorType = 'square',
      secondaryWave: OscillatorType = 'sawtooth',
    ) => {
      scheduleNote(ctx, output, primaryFreq, startOffset, duration, primaryWave, 0.95);
      scheduleNote(ctx, output, secondaryFreq, startOffset, duration, secondaryWave, 0.75);
    },
    [scheduleNote],
  );

  /**
   * Plays a single 4-beep high-output cycle (designed to repeat every 1.2s):
   * - 'classic': 4 rapid punchy 880Hz / 1320Hz alternating dual-tone square+sawtooth pulses
   * - 'digital': 4 rapid high-clarity 1046.5Hz / 1567.98Hz digital alarm clock pulses
   * - 'chime': 4 bright harmonic dual-oscillator bell pulses (880Hz -> 1108.73Hz -> 1318.51Hz -> 1760Hz)
   */
  const playAlarmTone = useCallback(
    (toneOverride?: AlarmTone, forcePlay = false) => {
      unlockAudio();
      if (!forcePlay && !soundEnabledRef.current) return;
      const chain = getAudioChain();
      if (!chain) return;
      const { ctx, output } = chain;

      const selectedTone = toneOverride ?? alarmToneRef.current;

      if (selectedTone === 'classic') {
        // 4 rapid alternating 880Hz / 1320Hz dual-tone beeps (square + sawtooth)
        scheduleDualAlarmPulse(ctx, output, 880, 1320, 0.0, 0.14, 'square', 'sawtooth');
        scheduleDualAlarmPulse(ctx, output, 1320, 880, 0.18, 0.14, 'square', 'sawtooth');
        scheduleDualAlarmPulse(ctx, output, 880, 1320, 0.36, 0.14, 'square', 'sawtooth');
        scheduleDualAlarmPulse(ctx, output, 1320, 1760, 0.54, 0.22, 'square', 'sawtooth');
      } else if (selectedTone === 'digital') {
        // High-piercing digital alarm clock 4 rapid pulses
        scheduleDualAlarmPulse(ctx, output, 1046.5, 1318.51, 0.0, 0.12, 'sawtooth', 'square');
        scheduleDualAlarmPulse(ctx, output, 1318.51, 1567.98, 0.16, 0.12, 'sawtooth', 'square');
        scheduleDualAlarmPulse(ctx, output, 1046.5, 1318.51, 0.32, 0.12, 'sawtooth', 'square');
        scheduleDualAlarmPulse(ctx, output, 1567.98, 2093.0, 0.48, 0.22, 'sawtooth', 'square');
      } else {
        // Loud bright harmonic chime (4 rapid ascending dual-tone pulses)
        scheduleDualAlarmPulse(ctx, output, 880, 1760, 0.0, 0.15, 'square', 'triangle');
        scheduleDualAlarmPulse(ctx, output, 1108.73, 2217.46, 0.18, 0.15, 'square', 'triangle');
        scheduleDualAlarmPulse(ctx, output, 1318.51, 2637.02, 0.36, 0.15, 'square', 'triangle');
        scheduleDualAlarmPulse(ctx, output, 1760, 880, 0.54, 0.28, 'square', 'sawtooth');
      }
    },
    [getAudioChain, scheduleDualAlarmPulse, unlockAudio],
  );

  const playUiClick = useCallback(() => {
    if (!buttonSoundEnabledRef.current) return;
    unlockAudio();
    const chain = getAudioChain();
    if (!chain) return;
    const { ctx, output } = chain;
    scheduleNote(ctx, output, 750, 0, 0.045, 'sine', 0.35);
  }, [getAudioChain, scheduleNote, unlockAudio]);

  const playTone = useCallback(
    (kind: SoundKind = 'complete') => {
      if (kind === 'complete') {
        if (!soundEnabledRef.current) return;
      } else {
        if (!buttonSoundEnabledRef.current) return;
      }
      unlockAudio();
      const chain = getAudioChain();
      if (!chain) return;
      const { ctx, output } = chain;

      switch (kind) {
        case 'start':
          scheduleNote(ctx, output, 587.33, 0, 0.1, 'triangle', 0.55); // D5
          scheduleNote(ctx, output, 880, 0.11, 0.14, 'triangle', 0.55); // A5
          break;
        case 'pause':
          scheduleNote(ctx, output, 659.25, 0, 0.1, 'sine', 0.55); // E5
          scheduleNote(ctx, output, 440, 0.11, 0.14, 'sine', 0.55); // A4
          break;
        case 'checkout':
          scheduleNote(ctx, output, 523.25, 0, 0.09, 'triangle', 0.55); // C5
          scheduleNote(ctx, output, 659.25, 0.1, 0.09, 'triangle', 0.55); // E5
          scheduleNote(ctx, output, 783.99, 0.2, 0.16, 'triangle', 0.6); // G5
          break;
        case 'click':
          scheduleNote(ctx, output, 750, 0, 0.045, 'sine', 0.35);
          break;
        case 'complete':
        default:
          playAlarmTone();
          break;
      }
    },
    [getAudioChain, playAlarmTone, scheduleNote, unlockAudio],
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

  const triggerUiVibrate = useCallback(
    (pattern: number | number[] = 35): boolean => {
      if (!buttonVibrationEnabledRef.current || !isVibrationSupported) return false;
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
    if (safetyTimeoutRef.current !== null) {
      window.clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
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
      if (alarmIntervalRef.current !== null) {
        window.clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }
      if (safetyTimeoutRef.current !== null) {
        window.clearTimeout(safetyTimeoutRef.current);
        safetyTimeoutRef.current = null;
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
      alarmIntervalRef.current = window.setInterval(fireCycle, ALARM_LOOP_INTERVAL_MS);

      // Safety auto-stop after 3 minutes so the alarm never gets stuck forever
      safetyTimeoutRef.current = window.setTimeout(() => {
        stopContinuousAlarm();
        onSafetyAutoStopRef.current?.();
      }, ALARM_SAFETY_AUTO_STOP_MS);
    },
    [isVibrationSupported, playAlarmTone, stopContinuousAlarm, unlockAudio],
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

  // Clean up interval & safety timeout on unmount
  useEffect(() => {
    return () => {
      if (alarmIntervalRef.current !== null) {
        window.clearInterval(alarmIntervalRef.current);
      }
      if (safetyTimeoutRef.current !== null) {
        window.clearTimeout(safetyTimeoutRef.current);
      }
    };
  }, []);

  const triggerAlert = useCallback(
    (kind: SoundKind = 'complete') => {
      if (kind === 'complete') {
        if (soundEnabledRef.current) {
          playTone('complete');
        }
        if (vibrationEnabledRef.current) {
          vibrate(ALARM_VIBRATION_PATTERN);
        }
        return;
      }

      if (kind === 'click') {
        playUiClick();
        triggerUiVibrate(35);
        return;
      }

      if (buttonSoundEnabledRef.current) {
        playTone(kind);
      }
      if (buttonVibrationEnabledRef.current) {
        if (kind === 'checkout') {
          triggerUiVibrate([120, 60, 160]);
        } else if (kind === 'start' || kind === 'pause') {
          triggerUiVibrate(70);
        } else {
          triggerUiVibrate(35);
        }
      }
    },
    [playTone, playUiClick, triggerUiVibrate, vibrate],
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

  const setUiSoundEnabled = useCallback(
    (enabled: boolean) => {
      setStoredButtonSound(enabled);
      writeStoredBoolean(BUTTON_SOUND_STORAGE_KEY, enabled);
      onToggleUiSound?.(enabled);
      onToggleButtonSound?.(enabled);
    },
    [onToggleButtonSound, onToggleUiSound],
  );

  const setUiVibrationEnabled = useCallback(
    (enabled: boolean) => {
      setStoredButtonVibration(enabled);
      writeStoredBoolean(BUTTON_VIBRATION_STORAGE_KEY, enabled);
      onToggleUiVibration?.(enabled);
      onToggleButtonVibration?.(enabled);
      if (!enabled && isVibrationSupported) {
        try {
          navigator.vibrate(0);
        } catch {
          // Ignore
        }
      }
    },
    [isVibrationSupported, onToggleButtonVibration, onToggleUiVibration],
  );

  const setButtonSoundEnabled = setUiSoundEnabled;
  const setButtonVibrationEnabled = setUiVibrationEnabled;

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

  const toggleUiSound = useCallback(() => {
    const next = !uiSoundEnabled;
    setUiSoundEnabled(next);
  }, [setUiSoundEnabled, uiSoundEnabled]);

  const toggleUiVibration = useCallback(() => {
    const next = !uiVibrationEnabled;
    setUiVibrationEnabled(next);
  }, [setUiVibrationEnabled, uiVibrationEnabled]);

  const toggleButtonSound = toggleUiSound;
  const toggleButtonVibration = toggleUiVibration;

  return {
    soundEnabled,
    vibrationEnabled,
    uiSoundEnabled,
    uiVibrationEnabled,
    buttonSoundEnabled,
    buttonVibrationEnabled,
    alarmTone,
    isVibrationSupported,
    isAlarmPlaying,
    unlockAudio,
    toggleSound,
    toggleVibration,
    toggleUiSound,
    toggleUiVibration,
    toggleButtonSound,
    toggleButtonVibration,
    setSoundEnabled,
    setVibrationEnabled,
    setUiSoundEnabled,
    setUiVibrationEnabled,
    setButtonSoundEnabled,
    setButtonVibrationEnabled,
    setAlarmTone,
    playUiClick,
    triggerUiVibrate,
    playTone,
    playAlarmTone,
    startContinuousAlarm,
    stopContinuousAlarm,
    testAlarm,
    vibrate,
    triggerAlert,
  };
}
