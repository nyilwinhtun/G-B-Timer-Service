import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseWakeLockOptions {
  /** Whether wake lock is enabled in user settings */
  enabled?: boolean;
  /** Whether any timer is currently active/running and requires screen wake lock */
  active?: boolean;
}

export interface UseWakeLockReturn {
  isSupported: boolean;
  isLocked: boolean;
  error: string | null;
  requestWakeLock: () => Promise<boolean>;
  releaseWakeLock: () => Promise<void>;
}

export function useWakeLock(options: UseWakeLockOptions = {}): UseWakeLockReturn {
  const { enabled = true, active = false } = options;

  const isSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    'wakeLock' in navigator &&
    typeof navigator.wakeLock?.request === 'function';

  const sentinelRef = useRef<WakeLockSentinel | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const releaseWakeLock = useCallback(async (): Promise<void> => {
    const current = sentinelRef.current;
    if (!current) {
      setIsLocked(false);
      return;
    }
    try {
      await current.release();
    } catch {
      // Ignore release errors if already released by the browser
    } finally {
      sentinelRef.current = null;
      setIsLocked(false);
    }
  }, []);

  const requestWakeLock = useCallback(async (): Promise<boolean> => {
    if (!isSupported || !enabled) {
      return false;
    }
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return false;
    }
    if (sentinelRef.current && !sentinelRef.current.released) {
      setIsLocked(true);
      return true;
    }
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setIsLocked(true);
      setError(null);

      const handleRelease = () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
        }
        setIsLocked(false);
      };

      sentinel.addEventListener('release', handleRelease, { once: true });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'WakeLock request failed';
      setError(message);
      setIsLocked(false);
      return false;
    }
  }, [enabled, isSupported]);

  // Synchronize wake lock with `enabled && active`
  useEffect(() => {
    if (enabled && active) {
      void requestWakeLock();
    } else {
      void releaseWakeLock();
    }
  }, [enabled, active, requestWakeLock, releaseWakeLock]);

  // Re-acquire wake lock when returning to foreground while timer is active
  useEffect(() => {
    if (!isSupported || !enabled || !active) return;

    const handleVisibilityOrFocus = () => {
      if (
        (typeof document === 'undefined' || document.visibilityState === 'visible') &&
        enabled &&
        active
      ) {
        void requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('pageshow', handleVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('pageshow', handleVisibilityOrFocus);
    };
  }, [isSupported, enabled, active, requestWakeLock]);

  // Release on unmount
  useEffect(() => {
    return () => {
      if (sentinelRef.current) {
        void sentinelRef.current.release().catch(() => undefined);
        sentinelRef.current = null;
      }
    };
  }, []);

  return {
    isSupported,
    isLocked,
    error,
    requestWakeLock,
    releaseWakeLock,
  };
}
