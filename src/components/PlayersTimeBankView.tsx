import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Edit3,
  History,
  Minus,
  Phone,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sliders,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CreatePlayerInput,
  PlayerOperationResult,
  UpdatePlayerInput,
} from '../hooks/usePlayers';
import {
  AnyStation,
  Player,
  PlayerHistoryEntry,
  StationCategory,
  THEME_PALETTES,
  ThemeMode,
} from '../types/timer';
import { formatDurationHMS } from '../utils/storage';

export const TIME_EDITOR_PRESETS: {
  id: string;
  label: string;
  hours: number;
  minutes: number;
  seconds: number;
}[] = [
  { id: '10h', label: '10h', hours: 10, minutes: 0, seconds: 10 * 3600 },
  { id: '5h', label: '5h', hours: 5, minutes: 0, seconds: 5 * 3600 },
  { id: '1h', label: '1h', hours: 1, minutes: 0, seconds: 1 * 3600 },
  { id: '45m', label: '45m', hours: 0, minutes: 45, seconds: 45 * 60 },
  { id: '30m', label: '30m', hours: 0, minutes: 30, seconds: 30 * 60 },
  { id: '15m', label: '15m', hours: 0, minutes: 15, seconds: 15 * 60 },
];

export function formatHistoryDelta(deltaSeconds: number, type: PlayerHistoryEntry['type']): string {
  const absSec = Math.abs(Math.floor(deltaSeconds));
  const h = Math.floor(absSec / 3600);
  const m = Math.floor((absSec % 3600) / 60);
  const s = absSec % 60;
  const sign = deltaSeconds >= 0 ? '+' : '-';
  const hm = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const timePart = s > 0 ? `${hm}:${String(s).padStart(2, '0')}` : hm;
  if (type === 'session_refund') {
    return `${sign}${timePart} refund`;
  }
  return `${sign}${timePart}`;
}

export interface PlayersTimeBankViewProps {
  players: Player[];
  filteredPlayers: Player[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onCreatePlayer: (input: CreatePlayerInput) => PlayerOperationResult;
  onEditPlayer: (id: string, patch: UpdatePlayerInput) => PlayerOperationResult;
  onDeletePlayer: (id: string) => void;
  onAddTime: (id: string, seconds: number, note?: string) => PlayerOperationResult;
  onDeductTime: (id: string, seconds: number, note?: string) => PlayerOperationResult;
  onSetBalance: (id: string, exactSeconds: number, note?: string) => PlayerOperationResult;
  stations: AnyStation[];
  onStartStationForPlayer: (
    category: StationCategory,
    stationId: number,
    playerId: string,
    durationSeconds: number,
  ) => { ok: boolean; error?: string };
  isLight: boolean;
  theme: ThemeMode;
  lang: 'my' | 'en';
}

export function PlayersTimeBankView({
  players,
  filteredPlayers,
  searchQuery,
  onSearchChange,
  onCreatePlayer,
  onEditPlayer,
  onDeletePlayer,
  onAddTime,
  onDeductTime,
  onSetBalance,
  stations,
  onStartStationForPlayer,
  isLight,
  theme,
  lang,
}: PlayersTimeBankViewProps) {
  const themePalette = THEME_PALETTES[theme] ?? THEME_PALETTES.dark;

  // Create Player Form State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newNote, setNewNote] = useState('');
  const [initialHours, setInitialHours] = useState('1');
  const [initialMinutes, setInitialMinutes] = useState('0');
  const [formError, setFormError] = useState<string | null>(null);

  // Flexible Time Editor (M3) Modal State
  const [balanceModalPlayerId, setBalanceModalPlayerId] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState<'add_deduct' | 'set'>('add_deduct');
  const [adjustDirection, setAdjustDirection] = useState<'add' | 'deduct'>('add');
  const [adjHours, setAdjHours] = useState('1');
  const [adjMinutes, setAdjMinutes] = useState('0');
  const [adjNote, setAdjNote] = useState('');
  const [editorError, setEditorError] = useState<string | null>(null);

  // Edit Player Details Modal State
  const [editModalPlayer, setEditModalPlayer] = useState<Player | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editNote, setEditNote] = useState('');

  // History Log (M4) & Station Assignment Modals
  const [historyModalPlayerId, setHistoryModalPlayerId] = useState<string | null>(null);
  const [assignModalPlayerId, setAssignModalPlayerId] = useState<string | null>(null);
  const [selectedStationKey, setSelectedStationKey] = useState<string>('');
  const [sessionHours, setSessionHours] = useState('1');
  const [sessionMinutes, setSessionMinutes] = useState('0');
  const [assignError, setAssignError] = useState<string | null>(null);

  const activeBalancePlayer = players.find((p) => p.id === balanceModalPlayerId) ?? null;
  const activeHistoryPlayer = players.find((p) => p.id === historyModalPlayerId) ?? null;
  const activeAssignPlayer = players.find((p) => p.id === assignModalPlayerId) ?? null;

  const idleStations = stations.filter(
    (s) => s.status === 'IDLE' && s.elapsedSeconds === 0 && (s.kind !== 'pool' || s.gamesPlayed === 0),
  );

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const hrs = Math.max(0, Number(initialHours) || 0);
    const mins = Math.max(0, Number(initialMinutes) || 0);
    const totalSec = Math.floor(hrs * 3600 + mins * 60);

    const res = onCreatePlayer({
      name: newName,
      phone: newPhone,
      note: newNote,
      initialBalanceSeconds: totalSec,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Failed to create player');
      return;
    }
    setNewName('');
    setNewPhone('');
    setNewNote('');
    setInitialHours('1');
    setInitialMinutes('0');
    setIsAddOpen(false);
  };

  const openFlexibleTimeEditor = (
    player: Player,
    mode: 'add_deduct' | 'set' = 'add_deduct',
    direction: 'add' | 'deduct' = 'add',
  ) => {
    setBalanceModalPlayerId(player.id);
    setEditorMode(mode);
    setAdjustDirection(direction);
    setEditorError(null);
    if (mode === 'set') {
      const h = Math.floor(player.balanceSeconds / 3600);
      const m = Math.floor((player.balanceSeconds % 3600) / 60);
      setAdjHours(String(h));
      setAdjMinutes(String(m));
    } else {
      setAdjHours('1');
      setAdjMinutes('0');
    }
    setAdjNote('');
  };

  const handleSelectTimePreset = (hours: number, minutes: number) => {
    setEditorError(null);
    setAdjHours(String(hours));
    setAdjMinutes(String(minutes));
  };

  const parsedInputSeconds = (() => {
    const hrs = Math.max(0, Math.floor(Number(adjHours) || 0));
    const mins = Math.max(0, Math.floor(Number(adjMinutes) || 0));
    return hrs * 3600 + mins * 60;
  })();

  const previewNewBalanceSeconds = (() => {
    if (!activeBalancePlayer) return 0;
    if (editorMode === 'set') {
      return parsedInputSeconds;
    }
    if (adjustDirection === 'add') {
      return activeBalancePlayer.balanceSeconds + parsedInputSeconds;
    }
    return Math.max(0, activeBalancePlayer.balanceSeconds - parsedInputSeconds);
  })();

  const executeTimeEditorAction = (
    overrideAction?: 'add' | 'deduct' | 'set',
    overrideSeconds?: number,
  ) => {
    if (!activeBalancePlayer) return;
    setEditorError(null);
    const totalSec = overrideSeconds !== undefined ? overrideSeconds : parsedInputSeconds;
    const action =
      overrideAction ?? (editorMode === 'set' ? 'set' : adjustDirection);

    if (action !== 'set' && totalSec <= 0) {
      setEditorError(
        lang === 'my'
          ? 'ကျေးဇူးပြု၍ 0 ထက်ကြီးသော အချိန် (HH:MM) ရွေးချယ်ပါ။'
          : 'Please enter a duration greater than 00h 00m.',
      );
      return;
    }

    let res: PlayerOperationResult;
    if (action === 'add') {
      res = onAddTime(activeBalancePlayer.id, totalSec, adjNote);
    } else if (action === 'deduct') {
      res = onDeductTime(activeBalancePlayer.id, totalSec, adjNote);
    } else {
      res = onSetBalance(activeBalancePlayer.id, totalSec, adjNote);
    }

    if (!res.ok) {
      setEditorError(res.error ?? 'Could not update player balance.');
      return;
    }
    setBalanceModalPlayerId(null);
  };

  const handleBalanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeTimeEditorAction();
  };

  const openEditModal = (player: Player) => {
    setEditModalPlayer(player);
    setEditName(player.name);
    setEditPhone(player.phone ?? '');
    setEditNote(player.note ?? '');
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalPlayer) return;
    const res = onEditPlayer(editModalPlayer.id, {
      name: editName,
      phone: editPhone,
      note: editNote,
    });
    if (!res.ok && res.error) {
      window.alert(res.error);
      return;
    }
    setEditModalPlayer(null);
  };

  const openAssignStationModal = (player: Player) => {
    setAssignError(null);
    setAssignModalPlayerId(player.id);
    const firstIdle = idleStations[0];
    if (firstIdle) {
      setSelectedStationKey(`${firstIdle.kind === 'game' ? 'ps4' : 'pool'}:${firstIdle.id}`);
    } else {
      setSelectedStationKey('');
    }
    const defaultSec = Math.min(3600, player.balanceSeconds);
    const h = Math.floor(defaultSec / 3600);
    const m = Math.floor((defaultSec % 3600) / 60);
    setSessionHours(String(h));
    setSessionMinutes(String(h === 0 && m === 0 && player.balanceSeconds > 0 ? 1 : m));
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAssignError(null);
    if (!activeAssignPlayer) return;

    if (activeAssignPlayer.balanceSeconds <= 0) {
      setAssignError(
        lang === 'my'
          ? 'လက်ကျန်အချိန် (0) ဖြစ်နေသောကြောင့် စတင်၍မရပါ။ အချိန်ဦးစွာဖြည့်ပါ။'
          : 'Cannot start session: Player has 0 remaining time balance!',
      );
      return;
    }
    if (!selectedStationKey) {
      setAssignError(
        lang === 'my' ? 'အားလပ်သော စက်/ခုံ ရွေးချယ်ပါ' : 'Please select an idle station.',
      );
      return;
    }
    const [catRaw, idRaw] = selectedStationKey.split(':');
    const category: StationCategory = catRaw === 'pool' ? 'pool' : 'ps4';
    const stationId = Number(idRaw);
    const hrs = Math.max(0, Math.floor(Number(sessionHours) || 0));
    const mins = Math.max(0, Math.floor(Number(sessionMinutes) || 0));
    const totalSec = hrs * 3600 + mins * 60;
    if (totalSec <= 0) {
      setAssignError(
        lang === 'my' ? 'ကစားမည့် အချိန် အမှန်ထည့်ပါ' : 'Please enter a valid duration.',
      );
      return;
    }
    const requestedSeconds = Math.min(activeAssignPlayer.balanceSeconds, totalSec);
    const res = onStartStationForPlayer(
      category,
      stationId,
      activeAssignPlayer.id,
      requestedSeconds,
    );
    if (!res.ok) {
      setAssignError(res.error ?? 'Failed to start station session');
      return;
    }
    setAssignModalPlayerId(null);
  };

  const totalBankedSeconds = players.reduce((acc, p) => acc + p.balanceSeconds, 0);

  return (
    <div className="space-y-4">
      {/* Header & Top KPI */}
      <div
        className={`rounded-2xl backdrop-blur-md border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${themePalette.surfaceCard}`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${themePalette.accentSoftBtn}`}
          >
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-extrabold text-base flex items-center gap-2">
              {lang === 'my'
                ? 'ပုံမှန်ကစားသမားများ (Regular Players)'
                : 'Regular Players & Members'}
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-mono tabular-nums font-bold border ${themePalette.accentSoftBtn}`}
              >
                {players.length}
              </span>
            </h2>
            <p className="text-xs text-slate-400 font-mono tabular-nums">
              {lang === 'my' ? 'စုစုပေါင်း လက်ကျန်အချိန် - ' : 'Total Stored Time: '}
              <span className={`font-bold ${themePalette.accentText}`}>
                {formatDurationHMS(totalBankedSeconds)}
              </span>
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsAddOpen((v) => !v)}
          className={`min-h-[42px] px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md ${themePalette.accentGradientBtn}`}
        >
          <UserPlus className="w-4 h-4" />
          <span>{lang === 'my' ? '+ ကစားသမားသစ် (+ Add Player)' : '+ Add Player'}</span>
        </motion.button>
      </div>

      {/* Collapsible Create Player Form */}
      <AnimatePresence initial={false}>
        {isAddOpen && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleCreateSubmit}
            className={`rounded-2xl backdrop-blur-md border p-4 space-y-3.5 overflow-hidden ${themePalette.surfaceCard}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <UserPlus className={`w-4 h-4 ${themePalette.accentText}`} />
                {lang === 'my' ? 'ကစားသမား အသစ်စာရင်းသွင်းရန်' : 'Add New Regular Player'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <p className="text-xs font-bold text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  {lang === 'my' ? 'အမည် *' : 'Player Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={lang === 'my' ? 'ဥပမာ - ကိုအောင်' : 'e.g. Ko Aung'}
                  className={`w-full min-h-[42px] px-3 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  {lang === 'my' ? 'ဖုန်းနံပါတ်' : 'Phone (Optional)'}
                </label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="09..."
                  className={`w-full min-h-[42px] px-3 rounded-xl border text-sm font-mono outline-none ${themePalette.surfaceInput}`}
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  {lang === 'my' ? 'မှတ်ချက်' : 'Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder={lang === 'my' ? 'VIP / PS5 member' : 'VIP / PS5 member'}
                  className={`w-full min-h-[42px] px-3 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
                />
              </div>
            </div>

            {/* Quick Initial Preset Chips */}
            <div>
              <span className="text-[11px] text-slate-400 block mb-1.5">
                {lang === 'my' ? 'ကနဦး အချိန်အမြန်ရွေးရန် -' : 'Quick Initial Time Presets:'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TIME_EDITOR_PRESETS.map((preset) => {
                  const isMatch =
                    Number(initialHours) === preset.hours &&
                    Number(initialMinutes) === preset.minutes;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setInitialHours(String(preset.hours));
                        setInitialMinutes(String(preset.minutes));
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all ${
                        isMatch
                          ? themePalette.accentSolidBtn
                          : isLight
                            ? 'bg-slate-100 border-slate-200 text-slate-700'
                            : 'bg-white/5 border-white/10 text-slate-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  {lang === 'my' ? 'ကနဦး နာရီ (HH)' : 'Initial Hours (HH)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={initialHours}
                  onChange={(e) => setInitialHours(e.target.value)}
                  className={`w-full min-h-[42px] px-3 rounded-xl border font-mono tabular-nums text-sm outline-none ${themePalette.surfaceInput}`}
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  {lang === 'my' ? 'ကနဦး မိနစ် (MM)' : 'Initial Minutes (MM)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={initialMinutes}
                  onChange={(e) => setInitialMinutes(e.target.value)}
                  className={`w-full min-h-[42px] px-3 rounded-xl border font-mono tabular-nums text-sm outline-none ${themePalette.surfaceInput}`}
                />
              </div>
              <div className="col-span-2 flex gap-2">
                <button
                  type="submit"
                  className={`flex-1 min-h-[42px] rounded-xl font-bold text-xs ${themePalette.accentSolidBtn}`}
                >
                  {lang === 'my' ? 'သိမ်းဆည်းမည် (Save Player)' : 'Save Player'}
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={
            lang === 'my'
              ? 'ကစားသမား အမည်ဖြင့် ရှာဖွေရန်... (Search players by name)'
              : 'Search players by name, phone, or note...'
          }
          className={`w-full min-h-[44px] pl-10 pr-9 rounded-2xl border text-sm outline-none ${themePalette.surfaceInput}`}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Players List Grid */}
      {filteredPlayers.length === 0 ? (
        <div
          className={`rounded-2xl backdrop-blur-md border p-8 text-center space-y-2 ${themePalette.surfaceCard}`}
        >
          <Users className="w-8 h-8 text-slate-400 mx-auto opacity-60" />
          <p className="text-sm font-bold">
            {lang === 'my' ? 'ပုံမှန်ကစားသမား စာရင်းမရှိသေးပါ' : 'No regular players found'}
          </p>
          <p className="text-xs text-slate-400">
            {lang === 'my'
              ? 'အချိန်ကြိုဝယ်ထားသော ကစားသမားများကို "+ Add Player" ဖြင့် မှတ်သားထားနိုင်ပါသည်'
              : 'Click "+ Add Player" to store prepaid time balances and auto-refund unused session time.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredPlayers.map((player) => {
            const hasBalance = player.balanceSeconds > 0;
            const activeStation = stations.find((s) => s.assignedPlayerId === player.id);

            return (
              <motion.div
                layout
                key={player.id}
                className={`rounded-2xl backdrop-blur-md border p-4 flex flex-col justify-between gap-3 ${themePalette.surfaceCard}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-extrabold text-base truncate">{player.name}</h3>
                      <button
                        type="button"
                        onClick={() => openEditModal(player)}
                        title={lang === 'my' ? 'အမည်/ဖုန်း ပြင်ရန်' : 'Edit Player Info'}
                        className="text-slate-400 hover:text-slate-200 p-1 rounded-lg"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {activeStation && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                          {activeStation.name}
                        </span>
                      )}
                    </div>
                    {player.phone && (
                      <p className="text-xs text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" />
                        {player.phone}
                      </p>
                    )}
                    {player.note && (
                      <p className="text-xs text-slate-400 mt-0.5 truncate">{player.note}</p>
                    )}
                  </div>

                  {/* Remaining Balance (HH:MM:SS using font-mono tabular-nums) */}
                  <div className="text-right shrink-0">
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                      {lang === 'my' ? 'လက်ကျန်အချိန်' : 'Remaining Balance'}
                    </span>
                    <span
                      className={`font-mono tabular-nums font-extrabold text-lg block ${
                        hasBalance ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatDurationHMS(player.balanceSeconds)}
                    </span>
                  </div>
                </div>

                {/* Primary Quick Action Buttons: Edit Time, History, Delete */}
                <div className="grid grid-cols-12 gap-2 pt-2 border-t border-white/10">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => openFlexibleTimeEditor(player, 'add_deduct', 'add')}
                    className={`col-span-5 min-h-[38px] px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 ${themePalette.accentSoftBtn}`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>{lang === 'my' ? 'Edit Time (အချိန်ပြင်)' : 'Edit Time'}</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setHistoryModalPlayerId(player.id)}
                    className={`col-span-4 min-h-[38px] px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 ${
                      isLight
                        ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>{lang === 'my' ? 'History' : 'History'}</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      if (
                        window.confirm(
                          lang === 'my'
                            ? `${player.name} ကို စာရင်းမှ ပယ်ဖျက်မည်မှာ သေချာပါသလား?`
                            : `Delete regular player "${player.name}"?`,
                        )
                      ) {
                        onDeletePlayer(player.id);
                      }
                    }}
                    title={lang === 'my' ? 'ဖျက်မည် (Delete)' : 'Delete'}
                    className="col-span-3 min-h-[38px] px-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-bold text-xs flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span className="truncate">{lang === 'my' ? 'Delete' : 'Delete'}</span>
                  </motion.button>
                </div>

                {/* Quick Station Link CTA */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    if (!hasBalance) {
                      openFlexibleTimeEditor(player, 'add_deduct', 'add');
                      return;
                    }
                    openAssignStationModal(player);
                  }}
                  className={`w-full min-h-[36px] px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 ${
                    hasBalance
                      ? themePalette.accentGradientBtn
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {hasBalance
                    ? lang === 'my'
                      ? 'စက် / ခုံ ချိတ်ဆက်၍ ကစားချိန်စတင်မည်'
                      : 'Link & Start on Idle Station'
                    : lang === 'my'
                      ? 'လက်ကျန် 00:00:00 — အချိန်ဖြည့်ရန် နှိပ်ပါ'
                      : '00:00:00 Balance — Tap to Add Time'}
                </motion.button>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Flexible Time Editor Modal (M3) */}
      <AnimatePresence>
        {activeBalancePlayer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setBalanceModalPlayerId(null)}
          >
            <motion.form
              onSubmit={handleBalanceSubmit}
              initial={{ y: 40, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${themePalette.surfaceModal}`}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                <div>
                  <h3 className="font-extrabold text-base flex items-center gap-2">
                    <Sliders className={`w-4 h-4 ${themePalette.accentText}`} />
                    {activeBalancePlayer.name} —{' '}
                    {lang === 'my' ? 'အချိန်ပြင်ဆင်ရန်' : 'Edit Time'}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                    {lang === 'my' ? 'လက်ရှိ လက်ကျန် - ' : 'Current Balance: '}
                    <span className="text-emerald-400 font-bold">
                      {formatDurationHMS(activeBalancePlayer.balanceSeconds)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBalanceModalPlayerId(null)}
                  className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Two Primary Modes: Add / Deduct vs Set Exact Time */}
              <div
                className={`p-1 rounded-2xl grid grid-cols-2 gap-1.5 border ${themePalette.surfaceSubtle}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setEditorMode('add_deduct');
                    setEditorError(null);
                  }}
                  className={`min-h-[40px] rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                    editorMode === 'add_deduct'
                      ? `${themePalette.accentSolidBtn} shadow-sm`
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'my' ? 'Add / Deduct (ပေါင်း/နုတ်)' : 'Add / Deduct'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditorMode('set');
                    setEditorError(null);
                    const h = Math.floor(activeBalancePlayer.balanceSeconds / 3600);
                    const m = Math.floor((activeBalancePlayer.balanceSeconds % 3600) / 60);
                    setAdjHours(String(h));
                    setAdjMinutes(String(m));
                  }}
                  className={`min-h-[40px] rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                    editorMode === 'set'
                      ? `${themePalette.accentSolidBtn} shadow-sm`
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'my' ? 'Set Exact Time (အတိအကျ)' : 'Set Exact Time'}
                  </span>
                </button>
              </div>

              {/* Add vs Deduct Sub-toggle when in Add / Deduct mode */}
              {editorMode === 'add_deduct' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustDirection('add')}
                    className={`min-h-[38px] rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all ${
                      adjustDirection === 'add'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-sm'
                        : isLight
                          ? 'bg-slate-100 border-slate-200 text-slate-600'
                          : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {lang === 'my' ? '+ အချိန်ပေါင်းထည့်မည် (Add)' : '+ Add Time'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjustDirection('deduct')}
                    className={`min-h-[38px] rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all ${
                      adjustDirection === 'deduct'
                        ? 'bg-rose-500/20 border-rose-400 text-rose-300 shadow-sm'
                        : isLight
                          ? 'bg-slate-100 border-slate-200 text-slate-600'
                          : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    <Minus className="w-3.5 h-3.5" />
                    {lang === 'my' ? '- အချိန်ပြန်နုတ်မည် (Deduct)' : '- Deduct Time'}
                  </button>
                </div>
              )}

              {/* One-Tap Preset Chips: 10h, 5h, 1h, 45m, 30m, 15m */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-400">
                    {lang === 'my'
                      ? 'အမြန်ရွေးချယ်ရန် (One-Tap Presets)'
                      : 'One-Tap Preset Chips'}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {editorMode === 'set'
                      ? lang === 'my'
                        ? 'တိုက်ရိုက်သတ်မှတ်ချိန်'
                        : 'Quick Set'
                      : adjustDirection === 'add'
                        ? lang === 'my'
                          ? '+ ပေါင်းထည့်မည့်ချိန်'
                          : 'Quick + Add'
                        : lang === 'my'
                          ? '- ပြန်နုတ်မည့်ချိန်'
                          : 'Quick - Deduct'}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {TIME_EDITOR_PRESETS.map((preset) => {
                    const isSelected =
                      Number(adjHours) === preset.hours &&
                      Number(adjMinutes) === preset.minutes;
                    const prefix =
                      editorMode === 'set'
                        ? ''
                        : adjustDirection === 'add'
                          ? '+'
                          : '-';
                    return (
                      <motion.button
                        key={preset.id}
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleSelectTimePreset(preset.hours, preset.minutes)}
                        className={`min-h-[38px] rounded-xl font-mono font-extrabold text-xs border transition-all flex items-center justify-center ${
                          isSelected
                            ? themePalette.accentSolidBtn
                            : isLight
                              ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                              : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-200'
                        }`}
                      >
                        {prefix}
                        {preset.label}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Hours (HH) and Minutes (MM) Numeric Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">
                    {lang === 'my' ? 'နာရီ (Hours - HH)' : 'Hours (HH)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={adjHours}
                    onChange={(e) => {
                      setEditorError(null);
                      setAdjHours(e.target.value);
                    }}
                    placeholder="00"
                    className={`w-full min-h-[44px] px-3.5 rounded-xl border font-mono tabular-nums font-bold text-base outline-none ${themePalette.surfaceInput}`}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">
                    {lang === 'my' ? 'မိနစ် (Minutes - MM)' : 'Minutes (MM)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={adjMinutes}
                    onChange={(e) => {
                      setEditorError(null);
                      setAdjMinutes(e.target.value);
                    }}
                    placeholder="00"
                    className={`w-full min-h-[44px] px-3.5 rounded-xl border font-mono tabular-nums font-bold text-base outline-none ${themePalette.surfaceInput}`}
                  />
                </div>
              </div>

              {/* Resulting Balance Live Preview */}
              <div
                className={`rounded-2xl p-3 border flex items-center justify-between text-xs ${themePalette.surfaceSubtle}`}
              >
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    {lang === 'my' ? 'လက်ရှိ လက်ကျန်' : 'Current'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-sm">
                    {formatDurationHMS(activeBalancePlayer.balanceSeconds)}
                  </span>
                </div>

                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                    {lang === 'my' ? 'ပြောင်းလဲပြီး လက်ကျန်' : 'New Balance'}
                  </span>
                  <span className="font-mono tabular-nums font-extrabold text-base text-emerald-400">
                    {formatDurationHMS(previewNewBalanceSeconds)}
                  </span>
                </div>
              </div>

              {/* Optional Short Note Field */}
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">
                  {lang === 'my' ? 'မှတ်ချက် (Optional Note)' : 'Short Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={adjNote}
                  onChange={(e) => setAdjNote(e.target.value)}
                  placeholder={
                    lang === 'my'
                      ? 'ဥပမာ - 10h Package ဝယ်ယူသည်'
                      : 'e.g. 10h package top-up / manual adjustment'
                  }
                  className={`w-full min-h-[42px] px-3 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
                />
              </div>

              {editorError && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{editorError}</span>
                </div>
              )}

              {/* Submit Button */}
              <motion.button
                type="submit"
                whileTap={{ scale: 0.95 }}
                className={`w-full min-h-[46px] rounded-xl font-extrabold text-sm shadow-lg ${
                  editorMode === 'add_deduct' && adjustDirection === 'deduct'
                    ? 'bg-rose-500 hover:bg-rose-400 text-white shadow-rose-500/20'
                    : themePalette.accentGradientBtn
                }`}
              >
                {editorMode === 'set'
                  ? lang === 'my'
                    ? `လက်ကျန်ချိန် ${formatDurationHMS(parsedInputSeconds)} သို့ သတ်မှတ်မည်`
                    : `Set Exact Balance (${formatDurationHMS(parsedInputSeconds)})`
                  : adjustDirection === 'add'
                    ? lang === 'my'
                      ? `+${formatDurationHMS(parsedInputSeconds)} အချိန်ပေါင်းထည့်မည်`
                      : `Add +${formatDurationHMS(parsedInputSeconds)} to Balance`
                    : lang === 'my'
                      ? `-${formatDurationHMS(parsedInputSeconds)} အချိန်နုတ်မည်`
                      : `Deduct -${formatDurationHMS(parsedInputSeconds)} from Balance`}
              </motion.button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Player Details Modal */}
      <AnimatePresence>
        {editModalPlayer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setEditModalPlayer(null)}
          >
            <motion.form
              onSubmit={handleEditSubmit}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${themePalette.surfaceModal}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base">
                  {lang === 'my' ? 'ကစားသမား အချက်အလက် ပြင်ရန်' : 'Edit Player Info'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditModalPlayer(null)}
                  className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  {lang === 'my' ? 'အမည် *' : 'Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={`w-full min-h-[44px] px-3 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  {lang === 'my' ? 'ဖုန်းနံပါတ်' : 'Phone'}
                </label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className={`w-full min-h-[44px] px-3 rounded-xl border text-sm font-mono outline-none ${themePalette.surfaceInput}`}
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">
                  {lang === 'my' ? 'မှတ်ချက်' : 'Note'}
                </label>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className={`w-full min-h-[44px] px-3 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
                />
              </div>

              <button
                type="submit"
                className={`w-full min-h-[46px] rounded-xl font-bold text-sm ${themePalette.accentGradientBtn}`}
              >
                {lang === 'my' ? 'သိမ်းဆည်းမည်' : 'Save Changes'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Start Station Session for Player Modal */}
      <AnimatePresence>
        {activeAssignPlayer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setAssignModalPlayerId(null)}
          >
            <motion.form
              onSubmit={handleAssignSubmit}
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${themePalette.surfaceModal}`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base flex items-center gap-2">
                    <UserCheck className={`w-4 h-4 ${themePalette.accentText}`} />
                    {activeAssignPlayer.name}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">
                    {lang === 'my' ? 'ရရှိနိုင်သော လက်ကျန်ချိန် - ' : 'Available Time: '}
                    <span className="text-emerald-400 font-bold">
                      {formatDurationHMS(activeAssignPlayer.balanceSeconds)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAssignModalPlayerId(null)}
                  className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {assignError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{assignError}</span>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                  {lang === 'my' ? 'အားလပ်သော စက် / ခုံ ရွေးချယ်ရန်' : 'Select Idle Station'}
                </label>
                {idleStations.length === 0 ? (
                  <p className="text-xs text-amber-300 bg-amber-500/15 border border-amber-500/30 rounded-xl p-3">
                    {lang === 'my'
                      ? 'လက်ရှိတွင် အားလပ်သော စက်/ခုံ မရှိပါ။'
                      : 'No idle stations available right now.'}
                  </p>
                ) : (
                  <select
                    value={selectedStationKey}
                    onChange={(e) => setSelectedStationKey(e.target.value)}
                    className={`w-full min-h-[44px] px-3 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
                  >
                    {idleStations.map((st) => {
                      const key = `${st.kind === 'game' ? 'ps4' : 'pool'}:${st.id}`;
                      return (
                        <option key={key} value={key} className="bg-slate-900 text-white">
                          {st.name}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              {/* Quick Duration Presets: 1h, 45m, 30m, All Balance */}
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                  {lang === 'my' ? 'ကစားမည့် အချိန် ရွေးချယ်ရန်' : 'Session Duration Presets'}
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {[
                    { label: '1h', h: 1, m: 0, sec: 3600 },
                    { label: '45m', h: 0, m: 45, sec: 2700 },
                    { label: '30m', h: 0, m: 30, sec: 1800 },
                  ].map((p) => {
                    const disabled = p.sec > activeAssignPlayer.balanceSeconds;
                    const active =
                      Number(sessionHours) === p.h && Number(sessionMinutes) === p.m;
                    return (
                      <button
                        key={p.label}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSessionHours(String(p.h));
                          setSessionMinutes(String(p.m));
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition-all ${
                          disabled
                            ? 'opacity-35 cursor-not-allowed bg-white/5 border-white/5 text-slate-500'
                            : active
                              ? themePalette.accentSolidBtn
                              : 'bg-white/5 border-white/10 text-slate-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      const h = Math.floor(activeAssignPlayer.balanceSeconds / 3600);
                      const m = Math.ceil((activeAssignPlayer.balanceSeconds % 3600) / 60);
                      setSessionHours(String(h));
                      setSessionMinutes(String(m));
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${themePalette.accentSoftBtn}`}
                  >
                    {lang === 'my' ? 'All Balance (အားလုံး)' : 'All Balance'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      {lang === 'my' ? 'နာရီ (HH)' : 'Hours (HH)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={sessionHours}
                      onChange={(e) => setSessionHours(e.target.value)}
                      className={`w-full min-h-[42px] px-3 rounded-xl border font-mono tabular-nums text-sm outline-none ${themePalette.surfaceInput}`}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      {lang === 'my' ? 'မိနစ် (MM)' : 'Minutes (MM)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={sessionMinutes}
                      onChange={(e) => setSessionMinutes(e.target.value)}
                      className={`w-full min-h-[42px] px-3 rounded-xl border font-mono tabular-nums text-sm outline-none ${themePalette.surfaceInput}`}
                    />
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-400">
                {lang === 'my'
                  ? 'မှတ်ချက် - သတ်မှတ်ချိန်မပြည့်မီ စောရပ်နားပါက ပိုနေသောအချိန်ကို ကစားသမား၏ Time Bank သို့ အလိုအလျောက် ပြန်ပေါင်းပေးပါမည်။'
                  : 'Note: Stopping or finishing the session early will automatically refund unused remaining seconds back to the player’s Time Bank.'}
              </p>

              <button
                type="submit"
                disabled={idleStations.length === 0}
                className={`w-full min-h-[46px] rounded-xl font-bold text-sm ${
                  idleStations.length > 0
                    ? themePalette.accentGradientBtn
                    : 'opacity-40 cursor-not-allowed bg-white/10 text-slate-400'
                }`}
              >
                {lang === 'my' ? 'အချိန်နုတ်၍ စတင်မည်' : 'Deduct Time & Start Session'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Player History Log Timeline Modal (M4) */}
      <AnimatePresence>
        {activeHistoryPlayer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
            onClick={() => setHistoryModalPlayerId(null)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${themePalette.surfaceModal}`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div>
                  <h3 className="font-extrabold text-base flex items-center gap-2">
                    <History className={`w-4 h-4 ${themePalette.accentText}`} />
                    {activeHistoryPlayer.name} —{' '}
                    {lang === 'my' ? 'အချိန်မှတ်တမ်း (History Log)' : 'Player History Log'}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                    {lang === 'my' ? 'လက်ရှိ လက်ကျန် - ' : 'Current Balance: '}
                    <span className="text-emerald-400 font-bold">
                      {formatDurationHMS(activeHistoryPlayer.balanceSeconds)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryModalPlayerId(null)}
                  className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Timeline */}
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {activeHistoryPlayer.history.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-10">
                    {lang === 'my' ? 'မှတ်တမ်း မရှိသေးပါ' : 'No history entries yet.'}
                  </p>
                ) : (
                  <div className="relative pl-4 border-l-2 border-white/10 space-y-3">
                    {activeHistoryPlayer.history.map((entry: PlayerHistoryEntry) => {
                      const isPositive = entry.deltaSeconds >= 0;
                      const badgeConfig = (() => {
                        switch (entry.type) {
                          case 'add':
                            return {
                              label: lang === 'my' ? 'Added (အချိန်ဖြည့်)' : 'Added',
                              classes:
                                'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
                              dot: 'bg-emerald-400',
                            };
                          case 'deduct':
                            return {
                              label: lang === 'my' ? 'Deducted (အချိန်နုတ်)' : 'Deducted',
                              classes: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
                              dot: 'bg-rose-400',
                            };
                          case 'set':
                            return {
                              label: lang === 'my' ? 'Set (သတ်မှတ်ချိန်)' : 'Set',
                              classes: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
                              dot: 'bg-cyan-400',
                            };
                          case 'session_start':
                            return {
                              label: lang === 'my' ? 'Played (ကစားချိန်)' : 'Played',
                              classes: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
                              dot: 'bg-amber-400',
                            };
                          case 'session_refund':
                            return {
                              label: lang === 'my' ? 'Refunded (ပြန်အမ်းချိန်)' : 'Refunded',
                              classes:
                                'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
                              dot: 'bg-emerald-400',
                            };
                        }
                      })();

                      return (
                        <div
                          key={entry.id}
                          className={`relative p-3 rounded-2xl border flex items-center justify-between gap-3 text-xs ${themePalette.surfaceSubtle}`}
                        >
                          {/* Timeline dot */}
                          <span
                            className={`absolute -left-[21px] top-4 w-2.5 h-2.5 rounded-full ring-4 ring-slate-950 ${badgeConfig.dot}`}
                          />

                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${badgeConfig.classes}`}
                              >
                                {badgeConfig.label}
                              </span>
                              {entry.stationName && (
                                <span className="font-bold text-xs truncate">
                                  • {entry.stationName}
                                </span>
                              )}
                            </div>
                            {entry.note && (
                              <p className="text-slate-300 truncate">{entry.note}</p>
                            )}
                            <p className="text-[10px] text-slate-400 font-mono tabular-nums">
                              {new Date(entry.timestamp).toLocaleString()}
                            </p>
                          </div>

                          <div className="text-right shrink-0 font-mono tabular-nums">
                            <span
                              className={`font-extrabold text-sm block ${
                                isPositive ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {formatHistoryDelta(entry.deltaSeconds, entry.type)}
                            </span>
                            <span className="text-[11px] text-slate-400 block mt-0.5">
                              {lang === 'my' ? 'လက်ကျန်' : 'Bal'}:{' '}
                              <strong className="text-slate-200">
                                {formatDurationHMS(entry.balanceAfterSeconds)}
                              </strong>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export interface StationPlayerStartModalProps {
  isOpen: boolean;
  station: AnyStation | null;
  category: StationCategory;
  players: Player[];
  isLight: boolean;
  theme: ThemeMode;
  lang: 'my' | 'en';
  onClose: () => void;
  onStartPlayerSession: (
    category: StationCategory,
    stationId: number,
    playerId: string,
    durationSeconds: number,
  ) => { ok: boolean; error?: string };
}

export function StationPlayerStartModal({
  isOpen,
  station,
  category,
  players,
  isLight: _isLight,
  theme,
  lang,
  onClose,
  onStartPlayerSession,
}: StationPlayerStartModalProps) {
  const themePalette = THEME_PALETTES[theme] ?? THEME_PALETTES.dark;
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');
  const [durationHours, setDurationHours] = useState<string>('1');
  const [durationMinutes, setDurationMinutes] = useState<string>('0');
  const [useAllBalance, setUseAllBalance] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedPlayer =
    players.find((p) => p.id === selectedPlayerId) ?? players[0] ?? null;

  const handleSelectPlayer = (id: string) => {
    setSelectedPlayerId(id);
    setErrorMsg(null);
    setUseAllBalance(false);
    const p = players.find((item) => item.id === id);
    if (p && p.balanceSeconds > 0) {
      const defaultSec = Math.min(3600, p.balanceSeconds);
      const h = Math.floor(defaultSec / 3600);
      const m = Math.floor((defaultSec % 3600) / 60);
      setDurationHours(String(h));
      setDurationMinutes(String(h === 0 && m === 0 ? 1 : m));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!station) return;
    const player = selectedPlayer;
    if (!player) {
      setErrorMsg(lang === 'my' ? 'ကစားသမား ရွေးချယ်ပါ' : 'Please select a player.');
      return;
    }
    if (player.balanceSeconds <= 0) {
      setErrorMsg(
        lang === 'my'
          ? `${player.name} တွင် လက်ကျန်အချိန် (0) ဖြစ်နေသောကြောင့် စတင်၍မရပါ။`
          : `${player.name} has 0 balance! Please top up their Time Bank first.`,
      );
      return;
    }

    const requestedSeconds = useAllBalance
      ? player.balanceSeconds
      : Math.floor(
          (Math.max(0, Number(durationHours) || 0) * 3600) +
            (Math.max(0, Number(durationMinutes) || 0) * 60),
        );

    if (!Number.isFinite(requestedSeconds) || requestedSeconds <= 0) {
      setErrorMsg(
        lang === 'my' ? 'ကစားမည့် အချိန် အမှန်ထည့်ပါ' : 'Please enter a valid session duration.',
      );
      return;
    }
    if (requestedSeconds > player.balanceSeconds) {
      setErrorMsg(
        lang === 'my'
          ? `ရွေးချယ်ထားသော အချိန်သည် လက်ကျန်အချိန် (${formatDurationHMS(player.balanceSeconds)}) ထက် ကျော်လွန်နေပါသည်။`
          : `Duration exceeds ${player.name}'s available balance (${formatDurationHMS(player.balanceSeconds)}).`,
      );
      return;
    }

    const res = onStartPlayerSession(category, station.id, player.id, requestedSeconds);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Could not start session');
      return;
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && station && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${themePalette.surfaceModal}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center ${themePalette.accentSoftBtn}`}
                >
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">{station.name}</h3>
                  <p className="text-xs text-slate-400">
                    {lang === 'my'
                      ? 'Time Bank ကစားသမားဖြင့် စတင်ရန်'
                      : 'Start Session with Player Time Bank'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {players.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                {lang === 'my'
                  ? 'ပုံမှန်ကစားသမား စာရင်းမရှိသေးပါ။ Players တက်ဘ်တွင် အရင်ထည့်သွင်းပါ။'
                  : 'No regular players registered yet. Add a player in the Players view first.'}
              </p>
            ) : (
              <>
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                    {lang === 'my' ? 'ကစားသမား ရွေးချယ်ရန်' : 'Select Regular Player'}
                  </label>
                  <select
                    value={selectedPlayer?.id ?? ''}
                    onChange={(e) => handleSelectPlayer(e.target.value)}
                    className={`w-full min-h-[44px] px-3 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
                  >
                    {players.map((p) => (
                      <option key={p.id} value={p.id} className="bg-slate-900 text-white">
                        {p.name} — {formatDurationHMS(p.balanceSeconds)}
                        {p.balanceSeconds <= 0 ? ' (0 BAL)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedPlayer && (
                  <div
                    className={`rounded-xl p-3 border flex items-center justify-between text-xs ${themePalette.surfaceSubtle}`}
                  >
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {lang === 'my' ? 'လက်ကျန်အချိန်' : 'Available Balance'}
                    </span>
                    <span
                      className={`font-mono tabular-nums font-extrabold text-sm ${
                        selectedPlayer.balanceSeconds > 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {formatDurationHMS(selectedPlayer.balanceSeconds)}
                    </span>
                  </div>
                )}

                {selectedPlayer && selectedPlayer.balanceSeconds <= 0 && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-300 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>
                      {lang === 'my'
                        ? 'လက်ကျန်အချိန် (0) ဖြစ်နေပါသည်။ ကစားချိန် မစတင်မီ အချိန်ဦးစွာ ဖြည့်သွင်းပါ။'
                        : 'This player has 0 remaining balance! Please top up time before starting.'}
                    </span>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                    {lang === 'my' ? 'ကစားမည့် အချိန် (Presets / HH:MM)' : 'Session Duration'}
                  </label>

                  {selectedPlayer && selectedPlayer.balanceSeconds > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2.5">
                      {[
                        { label: '1h', h: 1, m: 0, sec: 3600 },
                        { label: '45m', h: 0, m: 45, sec: 2700 },
                        { label: '30m', h: 0, m: 30, sec: 1800 },
                      ].map((p) => {
                        const disabled = p.sec > selectedPlayer.balanceSeconds;
                        const active =
                          !useAllBalance &&
                          Number(durationHours) === p.h &&
                          Number(durationMinutes) === p.m;
                        return (
                          <button
                            key={p.label}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              setUseAllBalance(false);
                              setDurationHours(String(p.h));
                              setDurationMinutes(String(p.m));
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border ${
                              disabled
                                ? 'opacity-35 cursor-not-allowed bg-white/5 border-white/5 text-slate-500'
                                : active
                                  ? themePalette.accentSolidBtn
                                  : 'bg-white/5 border-white/10 text-slate-300'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          setUseAllBalance(true);
                          const h = Math.floor(selectedPlayer.balanceSeconds / 3600);
                          const m = Math.floor((selectedPlayer.balanceSeconds % 3600) / 60);
                          setDurationHours(String(h));
                          setDurationMinutes(String(m));
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                          useAllBalance
                            ? themePalette.accentSolidBtn
                            : themePalette.accentSoftBtn
                        }`}
                      >
                        All Balance
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">
                        {lang === 'my' ? 'နာရီ (HH)' : 'Hours (HH)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={durationHours}
                        onChange={(e) => {
                          setUseAllBalance(false);
                          setDurationHours(e.target.value);
                        }}
                        className={`w-full min-h-[42px] px-3 rounded-xl border font-mono tabular-nums text-sm outline-none ${themePalette.surfaceInput}`}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">
                        {lang === 'my' ? 'မိနစ် (MM)' : 'Minutes (MM)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={durationMinutes}
                        onChange={(e) => {
                          setUseAllBalance(false);
                          setDurationMinutes(e.target.value);
                        }}
                        className={`w-full min-h-[42px] px-3 rounded-xl border font-mono tabular-nums text-sm outline-none ${themePalette.surfaceInput}`}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <RotateCcw className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                  <span>
                    {lang === 'my'
                      ? 'စောရပ်နားပါက ပိုနေသောအချိန်ကို အလိုအလျောက် ပြန်အမ်းပေးပါမည်။'
                      : 'Early stop automatically refunds unused time back to player balance.'}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={!selectedPlayer || selectedPlayer.balanceSeconds <= 0}
                  className={`w-full min-h-[46px] rounded-xl font-bold text-sm ${
                    selectedPlayer && selectedPlayer.balanceSeconds > 0
                      ? themePalette.accentGradientBtn
                      : 'opacity-40 cursor-not-allowed bg-white/10 text-slate-400'
                  }`}
                >
                  {lang === 'my' ? 'အချိန်နုတ်၍ စတင်မည်' : 'Deduct & Start Timer'}
                </button>
              </>
            )}
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
