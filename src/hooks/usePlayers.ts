import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, PlayerHistoryEntry } from '../types/timer';
import { loadPlayersFromStorage, savePlayersToStorage } from '../utils/storage';

export interface CreatePlayerInput {
  name: string;
  phone?: string;
  note?: string;
  initialBalanceSeconds?: number;
}

export interface UpdatePlayerInput {
  name?: string;
  phone?: string;
  note?: string;
}

export interface PlayerOperationResult {
  ok: boolean;
  error?: string;
  player?: Player;
  entry?: PlayerHistoryEntry;
}

export function usePlayers(initialPlayers?: Player[]) {
  const [players, setPlayers] = useState<Player[]>(() =>
    initialPlayers !== undefined ? initialPlayers : loadPlayersFromStorage(),
  );
  const [searchQuery, setSearchQuery] = useState('');

  const playersRef = useRef(players);
  playersRef.current = players;

  useEffect(() => {
    savePlayersToStorage(players);
  }, [players]);

  // Also flush players immediately on visibilitychange / pagehide / beforeunload
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const flushPlayers = () => {
      savePlayersToStorage(playersRef.current);
    };
    document.addEventListener('visibilitychange', flushPlayers);
    window.addEventListener('pagehide', flushPlayers);
    window.addEventListener('beforeunload', flushPlayers);
    return () => {
      document.removeEventListener('visibilitychange', flushPlayers);
      window.removeEventListener('pagehide', flushPlayers);
      window.removeEventListener('beforeunload', flushPlayers);
    };
  }, []);

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.phone && p.phone.toLowerCase().includes(q)) ||
        (p.note && p.note.toLowerCase().includes(q)),
    );
  }, [players, searchQuery]);

  const getPlayerById = useCallback(
    (playerId?: string | null): Player | undefined => {
      if (!playerId) return undefined;
      return players.find((p) => p.id === playerId);
    },
    [players],
  );

  const createPlayer = useCallback((input: CreatePlayerInput): PlayerOperationResult => {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      return { ok: false, error: 'Player name is required.' };
    }
    const now = Date.now();
    const initialSec = Math.max(0, Math.floor(input.initialBalanceSeconds ?? 0));
    const history: PlayerHistoryEntry[] = [];

    if (initialSec > 0) {
      history.push({
        id: `ph-${now}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now,
        type: 'add',
        deltaSeconds: initialSec,
        balanceAfterSeconds: initialSec,
        note: 'Initial balance',
      });
    }

    const newPlayer: Player = {
      id: `player-${now}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      phone: input.phone?.trim() || undefined,
      note: input.note?.trim() || undefined,
      balanceSeconds: initialSec,
      createdAt: now,
      updatedAt: now,
      history,
    };

    setPlayers((prev) => [newPlayer, ...prev]);
    return { ok: true, player: newPlayer };
  }, []);

  const editPlayer = useCallback(
    (playerId: string, patch: UpdatePlayerInput): PlayerOperationResult => {
      const existing = players.find((p) => p.id === playerId);
      if (!existing) {
        return { ok: false, error: 'Player not found.' };
      }
      const nextName = patch.name !== undefined ? patch.name.trim() : existing.name;
      if (!nextName) {
        return { ok: false, error: 'Player name cannot be empty.' };
      }

      const now = Date.now();
      const updatedPlayer: Player = {
        ...existing,
        name: nextName,
        phone:
          patch.phone !== undefined
            ? patch.phone.trim() || undefined
            : existing.phone,
        note:
          patch.note !== undefined ? patch.note.trim() || undefined : existing.note,
        updatedAt: now,
      };

      setPlayers((prev) => prev.map((p) => (p.id === playerId ? updatedPlayer : p)));
      return { ok: true, player: updatedPlayer };
    },
    [players],
  );

  const deletePlayer = useCallback((playerId: string): void => {
    setPlayers((prev) => prev.filter((p) => p.id !== playerId));
  }, []);

  const addPlayerTime = useCallback(
    (playerId: string, secondsToAdd: number, note?: string): PlayerOperationResult => {
      const addSec = Math.floor(secondsToAdd);
      if (!Number.isFinite(addSec) || addSec <= 0) {
        return { ok: false, error: 'Duration to add must be greater than 0.' };
      }
      const target = players.find((p) => p.id === playerId);
      if (!target) {
        return { ok: false, error: 'Player not found.' };
      }

      const now = Date.now();
      const nextBalance = target.balanceSeconds + addSec;
      const entry: PlayerHistoryEntry = {
        id: `ph-${now}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now,
        type: 'add',
        deltaSeconds: addSec,
        balanceAfterSeconds: nextBalance,
        note: note?.trim() || undefined,
      };

      const updated: Player = {
        ...target,
        balanceSeconds: nextBalance,
        updatedAt: now,
        history: [entry, ...target.history],
      };

      setPlayers((prev) => prev.map((p) => (p.id === playerId ? updated : p)));
      return { ok: true, player: updated, entry };
    },
    [players],
  );

  const deductPlayerTime = useCallback(
    (playerId: string, secondsToDeduct: number, note?: string): PlayerOperationResult => {
      const deductSec = Math.floor(secondsToDeduct);
      if (!Number.isFinite(deductSec) || deductSec <= 0) {
        return { ok: false, error: 'Duration to deduct must be greater than 0.' };
      }
      const target = players.find((p) => p.id === playerId);
      if (!target) {
        return { ok: false, error: 'Player not found.' };
      }
      if (target.balanceSeconds <= 0) {
        return { ok: false, error: 'Player has 0 remaining balance.' };
      }

      const now = Date.now();
      const actualDeducted = Math.min(target.balanceSeconds, deductSec);
      const nextBalance = Math.max(0, target.balanceSeconds - actualDeducted);
      const entry: PlayerHistoryEntry = {
        id: `ph-${now}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now,
        type: 'deduct',
        deltaSeconds: -actualDeducted,
        balanceAfterSeconds: nextBalance,
        note: note?.trim() || undefined,
      };

      const updated: Player = {
        ...target,
        balanceSeconds: nextBalance,
        updatedAt: now,
        history: [entry, ...target.history],
      };

      setPlayers((prev) => prev.map((p) => (p.id === playerId ? updated : p)));
      return { ok: true, player: updated, entry };
    },
    [players],
  );

  const setPlayerBalance = useCallback(
    (playerId: string, exactSeconds: number, note?: string): PlayerOperationResult => {
      const targetSec = Math.max(0, Math.floor(exactSeconds));
      if (!Number.isFinite(targetSec)) {
        return { ok: false, error: 'Invalid balance duration.' };
      }
      const target = players.find((p) => p.id === playerId);
      if (!target) {
        return { ok: false, error: 'Player not found.' };
      }

      const now = Date.now();
      const delta = targetSec - target.balanceSeconds;
      const entry: PlayerHistoryEntry = {
        id: `ph-${now}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now,
        type: 'set',
        deltaSeconds: delta,
        balanceAfterSeconds: targetSec,
        note: note?.trim() || undefined,
      };

      const updated: Player = {
        ...target,
        balanceSeconds: targetSec,
        updatedAt: now,
        history: [entry, ...target.history],
      };

      setPlayers((prev) => prev.map((p) => (p.id === playerId ? updated : p)));
      return { ok: true, player: updated, entry };
    },
    [players],
  );

  const recordSessionStart = useCallback(
    (
      playerId: string,
      allocatedSeconds: number,
      stationName: string,
      note?: string,
    ): PlayerOperationResult => {
      const target = players.find((p) => p.id === playerId);
      if (!target) {
        return { ok: false, error: 'Selected player not found.' };
      }
      if (target.balanceSeconds <= 0) {
        return {
          ok: false,
          error: `${target.name} has 00:00:00 balance! Please top up time before starting a session.`,
        };
      }

      const requested = Math.floor(allocatedSeconds);
      if (!Number.isFinite(requested) || requested <= 0) {
        return { ok: false, error: 'Session duration must be greater than 0 seconds.' };
      }
      if (requested > target.balanceSeconds) {
        return {
          ok: false,
          error: `Requested duration exceeds ${target.name}'s available balance.`,
        };
      }

      const now = Date.now();
      const nextBalance = Math.max(0, target.balanceSeconds - requested);
      const entry: PlayerHistoryEntry = {
        id: `ph-${now}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now,
        type: 'session_start',
        deltaSeconds: -requested,
        balanceAfterSeconds: nextBalance,
        stationName,
        note: note?.trim() || `Started session on ${stationName}`,
      };

      const updated: Player = {
        ...target,
        balanceSeconds: nextBalance,
        updatedAt: now,
        history: [entry, ...target.history],
      };

      setPlayers((prev) => prev.map((p) => (p.id === playerId ? updated : p)));
      return { ok: true, player: updated, entry };
    },
    [players],
  );

  const recordSessionRefund = useCallback(
    (
      playerId: string,
      refundSeconds: number,
      stationName: string,
      note?: string,
    ): PlayerOperationResult => {
      const refund = Math.floor(refundSeconds);
      if (!Number.isFinite(refund) || refund <= 0) {
        return { ok: false, error: 'No unused time to refund.' };
      }
      const target = players.find((p) => p.id === playerId);
      if (!target) {
        return { ok: false, error: 'Assigned player not found.' };
      }

      const now = Date.now();
      const nextBalance = target.balanceSeconds + refund;
      const entry: PlayerHistoryEntry = {
        id: `ph-${now}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now,
        type: 'session_refund',
        deltaSeconds: refund,
        balanceAfterSeconds: nextBalance,
        stationName,
        note: note?.trim() || `Auto-refund unused time from ${stationName}`,
      };

      const updated: Player = {
        ...target,
        balanceSeconds: nextBalance,
        updatedAt: now,
        history: [entry, ...target.history],
      };

      setPlayers((prev) => prev.map((p) => (p.id === playerId ? updated : p)));
      return { ok: true, player: updated, entry };
    },
    [players],
  );

  const replacePlayers = useCallback((nextPlayers: Player[]) => {
    setPlayers(nextPlayers);
  }, []);

  return {
    players,
    filteredPlayers,
    searchQuery,
    setSearchQuery,
    getPlayerById,
    createPlayer,
    editPlayer,
    deletePlayer,
    addPlayerTime,
    deductPlayerTime,
    setPlayerBalance,
    recordSessionStart,
    recordSessionRefund,
    replacePlayers,
  };
}
