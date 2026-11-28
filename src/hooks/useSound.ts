import { useCallback, useRef } from 'react';

export type SoundKind = 'start' | 'pause' | 'complete' | 'checkout' | 'click';

export interface UseSoundOptions {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  volume?: number;
  onToggleSound?: (enabled: boolean) => void;
  onToggleVibration?: (enabled: boolean) => void;
}

export interface UseSoundReturn {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  isVibrationSupported: boolean;
  toggleSound: () => void;
  toggleVibration: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setVibrationEnabled: (enabled: boolean) => void;
  playTone: (kind?: SoundKind) => void;
  vibrate: (pattern?: number | number[]) => boolean;
  triggerAlert: (kind?: SoundKind) => void;
}

export function useSound(options: UseSoundOptions): UseSoundReturn {
  const {
    soundEnabled,
    vibrationEnabled,
    volume = 0.7,
    onToggleSound,
    onToggleVibration,
  } = options;

  const audioCtxRef = useRef<AudioContext | null>(null);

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

  const playTone = useCallback(
    (kind: SoundKind = 'complete') => {
      if (!soundEnabled) return;
      const ctx = getAudioContext();
      if (!ctx) return;

      const safeVol = Math.max(0.01, Math.min(1, volume));
      const now = ctx.currentTime;

      const scheduleBeep = (
        freq: number,
        startOffset: number,
        duration: number,
        type: OscillatorType = 'sine',
      ) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + startOffset);

        gain.gain.setValueAtTime(0.001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(safeVol * 0.35, now + startOffset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration);
      };

      switch (kind) {
        case 'start':
          scheduleBeep(587.33, 0, 0.1, 'triangle'); // D5
          scheduleBeep(880, 0.11, 0.14, 'triangle'); // A5
          break;
        case 'pause':
          scheduleBeep(659.25, 0, 0.1, 'sine'); // E5
          scheduleBeep(440, 0.11, 0.14, 'sine'); // A4
          break;
        case 'checkout':
          scheduleBeep(523.25, 0, 0.09, 'triangle'); // C5
          scheduleBeep(659.25, 0.1, 0.09, 'triangle'); // E5
          scheduleBeep(783.99, 0.2, 0.16, 'triangle'); // G5
          break;
        case 'click':
          scheduleBeep(700, 0, 0.05, 'sine');
          break;
        case 'complete':
        default:
          scheduleBeep(880, 0, 0.16, 'square');
          scheduleBeep(987.77, 0.2, 0.16, 'square');
          scheduleBeep(1174.66, 0.4, 0.25, 'square');
          break;
      }
    },
    [soundEnabled, volume, getAudioContext],
  );

  const vibrate = useCallback(
    (pattern: number | number[] = [200, 100, 200]): boolean => {
      if (!vibrationEnabled || !isVibrationSupported) return false;
      try {
        return navigator.vibrate(pattern);
      } catch {
        return false;
      }
    },
    [vibrationEnabled, isVibrationSupported],
  );

  const triggerAlert = useCallback(
    (kind: SoundKind = 'complete') => {
      playTone(kind);
      if (kind === 'complete') {
        vibrate([250, 120, 250, 120, 350]);
      } else if (kind === 'checkout') {
        vibrate([120, 60, 160]);
      } else if (kind === 'start' || kind === 'pause') {
        vibrate(70);
      } else {
        vibrate(40);
      }
    },
    [playTone, vibrate],
  );

  const setSoundEnabled = useCallback(
    (enabled: boolean) => {
      onToggleSound?.(enabled);
    },
    [onToggleSound],
  );

  const setVibrationEnabled = useCallback(
    (enabled: boolean) => {
      onToggleVibration?.(enabled);
    },
    [onToggleVibration],
  );

  const toggleSound = useCallback(() => {
    onToggleSound?.(!soundEnabled);
  }, [onToggleSound, soundEnabled]);

  const toggleVibration = useCallback(() => {
    onToggleVibration?.(!vibrationEnabled);
  }, [onToggleVibration, vibrationEnabled]);

  return {
    soundEnabled,
    vibrationEnabled,
    isVibrationSupported,
    toggleSound,
    toggleVibration,
    setSoundEnabled,
    setVibrationEnabled,
    playTone,
    vibrate,
    triggerAlert,
  };
}
