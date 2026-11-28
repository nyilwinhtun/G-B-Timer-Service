import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Database,
  Disc,
  Download,
  Gamepad2,
  Minus,
  Monitor,
  Music,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Settings,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { StationCostBreakdown } from '../hooks/useTimer';
import {
  AlarmTone,
  AnyStation,
  GameStationType,
  PoolTableSize,
  PosCategory,
  ProductCategory,
  ProductItem,
  StationCategory,
  THEME_PALETTES,
  ThemeMode,
  TimerPreset,
  TimerSettings,
} from '../types/timer';
import { formatDurationHMS } from '../utils/storage';

const POS_CATEGORIES: { id: PosCategory; labelEn: string; labelMy: string }[] = [
  { id: 'ALL', labelEn: 'All', labelMy: 'အားလုံး' },
  { id: 'DRINKS', labelEn: 'Drinks', labelMy: 'အအေး' },
  { id: 'SNACKS', labelEn: 'Snacks', labelMy: 'မုန့်' },
  { id: 'BEER', labelEn: 'Beer', labelMy: 'ဘီယာ' },
  { id: 'LIQUOR', labelEn: 'Liquor', labelMy: 'အရက်' },
  { id: 'CIGARETTE', labelEn: 'Cigarette', labelMy: 'ဆေးလိပ်' },
];

const ALARM_TONE_OPTIONS: {
  id: AlarmTone;
  labelEn: string;
  labelMy: string;
  descEn: string;
}[] = [
  {
    id: 'classic',
    labelEn: 'Classic Beep',
    labelMy: 'Classic Beep (ရိုးရိုးအချက်ပေးသံ)',
    descEn: 'Crisp triple-pulse quartz alarm',
  },
  {
    id: 'digital',
    labelEn: 'Digital Alarm',
    labelMy: 'Digital Alarm (ဒစ်ဂျစ်တယ်သံ)',
    descEn: 'Fast alternating electronic chirp',
  },
  {
    id: 'chime',
    labelEn: 'Soft Chime',
    labelMy: 'Soft Chime (ခေါင်းလောင်းသံချို)',
    descEn: 'Warm harmonic bell arpeggio',
  },
];

export interface AlarmAlertModalProps {
  ringingStations: AnyStation[];
  calculateStationCosts: (station: AnyStation) => StationCostBreakdown;
  isLight: boolean;
  theme?: ThemeMode;
  lang: 'my' | 'en';
  onStopStationAlarm: (category: StationCategory, id: number) => void;
  onStopAllAlarms: () => void;
  onSnoozeStationAlarm: (category: StationCategory, id: number, extraSeconds?: number) => void;
  onOpenCheckoutModal: (category: StationCategory, station: AnyStation) => void;
}

export function AlarmAlertModal({
  ringingStations,
  calculateStationCosts,
  isLight,
  theme = 'dark',
  lang,
  onStopStationAlarm,
  onStopAllAlarms,
  onSnoozeStationAlarm,
  onOpenCheckoutModal,
}: AlarmAlertModalProps) {
  const themePalette = THEME_PALETTES[theme] ?? THEME_PALETTES.dark;
  const isOpen = ringingStations.length > 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.9, y: 30, opacity: 0 }}
            animate={{
              scale: 1,
              y: 0,
              opacity: 1,
              boxShadow: [
                '0 0 25px -4px rgba(244,63,94,0.45)',
                '0 0 55px 2px rgba(244,63,94,0.85)',
                '0 0 25px -4px rgba(244,63,94,0.45)',
              ],
            }}
            exit={{ scale: 0.9, y: 20, opacity: 0 }}
            transition={{
              type: 'spring',
              stiffness: 380,
              damping: 26,
              boxShadow: { duration: 1.2, repeat: Infinity, ease: 'easeInOut' },
            }}
            className={`w-full max-w-md rounded-3xl border-2 border-rose-500 p-5 sm:p-6 space-y-5 ${themePalette.surfaceModal}`}
          >
            {/* Pulsing Alarm Icon & Title */}
            <div className="flex flex-col items-center text-center space-y-2.5">
              <div className="relative">
                <span className="absolute inset-0 rounded-full bg-rose-500/40 animate-ping" />
                <div className="relative w-16 h-16 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-xl shadow-rose-500/40">
                  <BellRing className="w-8 h-8 animate-bounce" />
                </div>
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/40">
                  {lang === 'my' ? 'အချိန်ပြည့် သတိပေးချက်' : "TIME'S UP ALARM"}
                </span>
                <h3 className="text-xl font-extrabold mt-1.5">
                  {ringingStations.length === 1
                    ? ringingStations[0].name
                    : lang === 'my'
                      ? `${ringingStations.length} ခု အချိန်ပြည့်သွားပါပြီ`
                      : `${ringingStations.length} Stations Completed!`}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {lang === 'my'
                    ? 'သတ်မှတ်ထားသော အချိန် (00:00) ပြည့်သွားပါပြီ'
                    : 'Countdown timer reached 00:00'}
                </p>
              </div>
            </div>

            {/* List of ringing stations with individual Snooze / Checkout / Stop */}
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {ringingStations.map((st) => {
                const cat: StationCategory = st.kind === 'game' ? 'ps4' : 'pool';
                const costs = calculateStationCosts(st);
                return (
                  <div
                    key={`${st.kind}-${st.id}`}
                    className={`rounded-2xl p-3.5 border border-rose-500/40 space-y-3 ${
                      isLight ? 'bg-rose-50/90' : 'bg-rose-950/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-sm">{st.name}</p>
                        <p className="text-xs text-slate-400 font-mono tabular-nums">
                          {lang === 'my' ? 'ကြာချိန်' : 'Elapsed'}:{' '}
                          {formatDurationHMS(st.elapsedSeconds)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 block">
                          {lang === 'my' ? 'ကျသင့်ငွေ' : 'Total Due'}
                        </span>
                        <span className="font-mono font-extrabold text-sm text-emerald-400">
                          {costs.grandTotal.toLocaleString()} MMK
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => onSnoozeStationAlarm(cat, st.id, 300)}
                        className="min-h-[40px] px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {lang === 'my' ? '+၅ မိနစ် တိုးမည်' : 'Snooze +5 Min'}
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          onStopStationAlarm(cat, st.id);
                          onOpenCheckoutModal(cat, st);
                        }}
                        className="min-h-[40px] px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/40 font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {lang === 'my' ? 'ငွေရှင်းမည်' : 'Checkout'}
                      </motion.button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Big Prominent Stop Alarm CTA */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onStopAllAlarms}
              className="w-full min-h-[54px] rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-400 hover:to-red-500 text-white font-extrabold text-base flex items-center justify-center gap-2.5 shadow-xl shadow-rose-500/35 border border-rose-400"
            >
              <BellOff className="w-5 h-5" />
              {lang === 'my' ? 'အချက်ပေးသံ ပိတ်မည် (Stop Alarm)' : 'Stop Alarm'}
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface OrderModalProps {
  isOpen: boolean;
  station: AnyStation | null;
  category: StationCategory;
  products: ProductItem[];
  isLight: boolean;
  theme?: ThemeMode;
  lang: 'my' | 'en';
  onClose: () => void;
  onAddOrder: (category: StationCategory, stationId: number, productId: number) => void;
  onRemoveOrder: (category: StationCategory, stationId: number, productId: number) => void;
}

export function StationOrderModal({
  isOpen,
  station,
  category,
  products,
  isLight,
  theme = 'dark',
  lang,
  onClose,
  onAddOrder,
  onRemoveOrder,
}: OrderModalProps) {
  const [selectedCat, setSelectedCat] = useState<PosCategory>('ALL');
  const themePalette = THEME_PALETTES[theme] ?? THEME_PALETTES.dark;

  const filteredProducts =
    selectedCat === 'ALL'
      ? products
      : products.filter((p) => p.category === selectedCat);

  const orderTotal =
    station?.orders.reduce((sum, item) => sum + item.price * item.qty, 0) ?? 0;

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
          <motion.div
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl border p-5 overflow-hidden ${themePalette.surfaceModal}`}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${themePalette.accentSoftBtn}`}>
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">{station.name}</h3>
                  <p className="text-xs text-slate-400">
                    {lang === 'my' ? 'စားသောက်ဖွယ်ရာ ထည့်သွင်းရန်' : 'Add Food & Drinks to Station'}
                  </p>
                </div>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-400"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-3 shrink-0">
              {POS_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                    selectedCat === cat.id
                      ? `${themePalette.accentSolidBtn} shadow-sm`
                      : isLight
                        ? 'bg-slate-100 border-slate-200 text-slate-600'
                        : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  {lang === 'my' ? cat.labelMy : cat.labelEn}
                </button>
              ))}
            </div>

            {/* Product List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 my-1">
              {filteredProducts.map((product) => {
                const ordered = station.orders.find((o) => o.id === product.id);
                const qty = ordered?.qty ?? 0;

                return (
                  <div
                    key={product.id}
                    className={`flex items-center justify-between p-3 rounded-2xl border ${
                      qty > 0
                        ? themePalette.accentSoftBtn
                        : isLight
                          ? 'bg-slate-50 border-slate-200/80'
                          : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-sm truncate">{product.name}</p>
                      <p className={`text-xs font-mono tabular-nums ${themePalette.accentText}`}>
                        {product.price.toLocaleString()} MMK
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {qty > 0 && (
                        <>
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.9 }}
                            onClick={() => onRemoveOrder(category, station.id, product.id)}
                            className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center justify-center"
                          >
                            <Minus className="w-4 h-4" />
                          </motion.button>
                          <span className="w-7 text-center font-mono font-bold tabular-nums text-sm">
                            {qty}
                          </span>
                        </>
                      )}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onAddOrder(category, station.id, product.id)}
                        className={`w-10 h-10 rounded-xl font-bold flex items-center justify-center shadow-sm ${themePalette.accentSolidBtn}`}
                      >
                        <Plus className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="pt-3 mt-2 border-t border-white/10 flex items-center justify-between gap-3">
              <div>
                <span className="text-xs text-slate-400 block">
                  {lang === 'my' ? 'မှာယူမှု စုစုပေါင်း' : 'Order Subtotal'}
                </span>
                <span className="text-lg font-mono font-extrabold tabular-nums text-emerald-400">
                  {orderTotal.toLocaleString()} MMK
                </span>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onClose}
                className={`min-h-[46px] px-6 rounded-xl font-bold text-sm ${themePalette.accentGradientBtn}`}
              >
                {lang === 'my' ? 'ပြီးပြီ' : 'Done'}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface CheckoutModalProps {
  isOpen: boolean;
  station: AnyStation | null;
  category: StationCategory;
  costs: StationCostBreakdown | null;
  shopName: string;
  isLight: boolean;
  theme?: ThemeMode;
  lang: 'my' | 'en';
  onClose: () => void;
  onConfirmCheckout: (category: StationCategory, stationId: number, printed: boolean) => void;
}

export function CheckoutModal({
  isOpen,
  station,
  category,
  costs,
  shopName,
  isLight,
  theme = 'dark',
  lang,
  onClose,
  onConfirmCheckout,
}: CheckoutModalProps) {
  const themePalette = THEME_PALETTES[theme] ?? THEME_PALETTES.dark;
  return (
    <AnimatePresence>
      {isOpen && station && costs && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 60, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${themePalette.surfaceModal}`}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">
                    {lang === 'my' ? 'ငွေရှင်းပြေစာ' : 'Checkout Receipt'}
                  </h3>
                  <p className="text-xs text-slate-400">{shopName}</p>
                </div>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-400"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            {/* Receipt Details Card */}
            <div
              className={`rounded-2xl p-4 border space-y-3 ${themePalette.surfaceSubtle}`}
            >
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">
                  {lang === 'my' ? 'စက် / ခုံအမည်' : 'Station'}
                </span>
                <span className="font-bold">{station.name}</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">
                  {lang === 'my' ? 'စတင်ချိန်' : 'Start Time'}
                </span>
                <span className="font-mono tabular-nums">{station.startTime ?? '--:--'}</span>
              </div>

              {station.kind === 'pool' && station.mode === 'GAME' ? (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">
                    {lang === 'my' ? 'ကစားခဲ့သည့်ပွဲရေ' : 'Games Played'}
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {station.gamesPlayed} {lang === 'my' ? 'ပွဲ' : 'Games'}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {lang === 'my' ? 'ကြာချိန်' : 'Elapsed Time'}
                  </span>
                  <span className={`font-mono font-bold tabular-nums ${themePalette.accentText}`}>
                    {formatDurationHMS(station.elapsedSeconds)}
                  </span>
                </div>
              )}

              <div className="border-t border-white/10 pt-2.5 flex items-center justify-between text-sm">
                <span className="text-slate-400">
                  {lang === 'my' ? 'ကစားချိန်ကျသင့်ငွေ' : 'Session Charge'}
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {costs.timeCost.toLocaleString()} MMK
                </span>
              </div>

              {station.orders.length > 0 && (
                <div className="border-t border-white/10 pt-2.5 space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
                    {lang === 'my' ? 'စားသောက်ဖွယ်ရာများ' : 'POS Orders'}
                  </span>
                  {station.orders.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="text-slate-300">
                        {item.name} × {item.qty}
                      </span>
                      <span className="font-mono tabular-nums">
                        {(item.price * item.qty).toLocaleString()} MMK
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-white/10 pt-3 flex items-center justify-between">
                <span className="font-bold text-sm">
                  {lang === 'my' ? 'စုစုပေါင်း ကျသင့်ငွေ' : 'Grand Total'}
                </span>
                <span className="text-xl font-mono font-extrabold tabular-nums text-emerald-400">
                  {costs.grandTotal.toLocaleString()} MMK
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  onConfirmCheckout(category, station.id, true);
                  window.print();
                }}
                className={`min-h-[48px] rounded-xl font-bold text-xs flex items-center justify-center gap-2 border ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 text-slate-700'
                    : 'bg-white/5 border-white/10 text-slate-200'
                }`}
              >
                <Printer className={`w-4 h-4 ${themePalette.accentText}`} />
                {lang === 'my' ? 'ဘောင်ချာထုတ်မည်' : 'Print & Pay'}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onConfirmCheckout(category, station.id, false)}
                className={`min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg ${themePalette.accentGradientBtn}`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {lang === 'my' ? 'ငွေသိမ်းမည်' : 'Confirm Pay'}
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface AddStationModalProps {
  isOpen: boolean;
  isLight: boolean;
  theme?: ThemeMode;
  lang: 'my' | 'en';
  onClose: () => void;
  onAddStation: (
    type: GameStationType | 'pool',
    customName?: string,
    tableSize?: PoolTableSize,
  ) => void;
}

export function AddStationModal({
  isOpen,
  isLight,
  theme = 'dark',
  lang,
  onClose,
  onAddStation,
}: AddStationModalProps) {
  const [stationKind, setStationKind] = useState<GameStationType | 'pool'>('ps4');
  const [tableSize, setTableSize] = useState<PoolTableSize>('small');
  const [customName, setCustomName] = useState('');
  const themePalette = THEME_PALETTES[theme] ?? THEME_PALETTES.dark;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddStation(
      stationKind,
      customName.trim() || undefined,
      stationKind === 'pool' ? tableSize : undefined,
    );
    setCustomName('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ y: 50, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 50, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${themePalette.surfaceModal}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">
                {lang === 'my' ? 'စက် / ဘိလိယက်ခုံ အသစ်ထည့်ရန်' : 'Add New Station'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'ps4', label: 'PS4 Console', icon: Gamepad2 },
                { id: 'ps5', label: 'PS5 Console', icon: Sparkles },
                { id: 'computer', label: 'Gaming PC', icon: Monitor },
                { id: 'pool', label: 'Pool Table', icon: Disc },
              ].map((option) => {
                const Icon = option.icon;
                const active = stationKind === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setStationKind(option.id as GameStationType | 'pool')}
                    className={`min-h-[48px] p-3 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all ${
                      active
                        ? themePalette.accentSoftActive
                        : isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-600'
                          : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>

            {stationKind === 'pool' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTableSize('small')}
                  className={`min-h-[42px] rounded-xl text-xs font-bold border ${
                    tableSize === 'small'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                >
                  {lang === 'my' ? 'ခုံသေး (Small)' : 'Small Table'}
                </button>
                <button
                  type="button"
                  onClick={() => setTableSize('large')}
                  className={`min-h-[42px] rounded-xl text-xs font-bold border ${
                    tableSize === 'large'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                >
                  {lang === 'my' ? 'ခုံကြီး (Large)' : 'Large Table'}
                </button>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                {lang === 'my' ? 'အမည် (မထည့်ပါက အလိုအလျောက်ပေးမည်)' : 'Custom Name (Optional)'}
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={
                  stationKind === 'pool' ? 'e.g. Table - 3' : 'e.g. TV - 3 (PS5)'
                }
                className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
              />
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.94 }}
              className={`w-full min-h-[48px] rounded-xl font-bold text-sm shadow-lg ${themePalette.accentGradientBtn}`}
            >
              {lang === 'my' ? 'အသစ်ထည့်မည်' : 'Create Station'}
            </motion.button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface SettingsModalProps {
  isOpen: boolean;
  settings: TimerSettings;
  presets: TimerPreset[];
  isLight: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<TimerSettings>) => void;
  onAddPreset: (label: string, durationSeconds: number) => void;
  onRemovePreset: (id: string) => void;
  onTestAlarm?: (tone?: AlarmTone) => void;
  onExportBackup?: () => void;
  onImportBackup?: (file: File, mode: 'replace' | 'merge') => Promise<{ ok: boolean; error?: string; cancelled?: boolean }>;
  isInstallable?: boolean;
  onInstallApp?: () => Promise<boolean>;
}

export function SettingsModal({
  isOpen,
  settings,
  presets,
  isLight,
  onClose,
  onUpdateSettings,
  onAddPreset,
  onRemovePreset,
  onTestAlarm,
  onExportBackup,
  onImportBackup,
  isInstallable,
  onInstallApp,
}: SettingsModalProps) {
  const [presetMinutes, setPresetMinutes] = useState('');
  const [presetLabel, setPresetLabel] = useState('');
  const [backupStatus, setBackupStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lang = settings.lang;
  const themePalette = THEME_PALETTES[settings.theme] ?? THEME_PALETTES.dark;
  const uiSoundOn = Boolean(settings.uiSoundEnabled);
  const uiVibrationOn = Boolean(settings.uiVibrationEnabled);
  const buildStamp =
    typeof __APP_BUILD_STAMP__ !== 'undefined' ? __APP_BUILD_STAMP__ : '2026.11';

  const handleCheckForUpdate = async () => {
    setIsCheckingUpdate(true);
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          registrations.map(async (registration) => {
            await registration.update();
            if (registration.waiting) {
              registration.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          }),
        );
      }
    } catch (err) {
      console.warn('Manual PWA update check failed:', err);
    } finally {
      window.location.reload();
    }
  };

  const handleAddPreset = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(presetMinutes);
    if (!Number.isFinite(mins) || mins <= 0) return;
    const label = presetLabel.trim() || `${mins} Min`;
    onAddPreset(label, mins * 60);
    setPresetMinutes('');
    setPresetLabel('');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 50, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 50, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border p-5 space-y-5 ${themePalette.surfaceModal}`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${themePalette.accentSoftBtn}`}>
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">
                    {lang === 'my' ? 'ဆိုင်နှင့် နှုန်းထား ပြင်ဆင်ချက်' : 'Shop & Pricing Settings'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {lang === 'my' ? 'အလိုအလျောက် သိမ်းဆည်းပေးပါသည်' : 'Changes are saved automatically'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Subtle PWA Install App Banner inside Settings when installable */}
            {isInstallable && onInstallApp && (
              <div
                className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${themePalette.surfaceSubtle}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${themePalette.accentSoftBtn}`}
                  >
                    <Download className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate">
                      {lang === 'my' ? 'App အဖြစ် သွင်းယူရန်' : 'Install GB Timer App'}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {lang === 'my'
                        ? 'ဖုန်း သို့မဟုတ် ကွန်ပျူတာတွင် Offline သုံးနိုင်သည်'
                        : 'Add to Home Screen for full-screen offline use'}
                    </p>
                  </div>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    void onInstallApp();
                  }}
                  className={`min-h-[38px] px-3.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shrink-0 ${themePalette.accentSolidBtn}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'my' ? 'Install App' : 'Install App'}</span>
                </motion.button>
              </div>
            )}

            {/* Shop Name */}
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                {lang === 'my' ? 'ဆိုင်အမည်' : 'Shop Name'}
              </label>
              <input
                type="text"
                value={settings.shopName}
                onChange={(e) => onUpdateSettings({ shopName: e.target.value })}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
              />
            </div>

            {/* Dedicated UI Button Sound & Vibration Section */}
            <div className={`rounded-2xl p-4 border space-y-3 ${themePalette.surfaceSubtle}`}>
              <div>
                <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${themePalette.accentText}`}>
                  <Volume2 className="w-3.5 h-3.5" />
                  {lang === 'my'
                    ? 'ခလုတ်နှိပ် အသံနှင့် တုန်ခါမှု (Button Feedback)'
                    : 'Button Sound & Vibration (UI Feedback)'}
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {lang === 'my'
                    ? 'အောက်ခြေ Tab များနှင့် ခလုတ်များနှိပ်သည့်အခါ အသံ/တုန်ခါမှု အဖွင့်အပိတ်'
                    : 'Controls tap sound and haptic vibration for navigation tabs and buttons'}
                </p>
              </div>

              <div className="space-y-2.5">
                {/* ခလုတ်နှိပ်သံ (Button Sound) */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={uiSoundOn}
                  onClick={() =>
                    onUpdateSettings({
                      uiSoundEnabled: !uiSoundOn,
                      buttonSoundEnabled: !uiSoundOn,
                    })
                  }
                  className={`w-full min-h-[52px] px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 transition-all ${
                    uiSoundOn
                      ? themePalette.accentSoftActive
                      : isLight
                        ? 'bg-slate-100 border-slate-200 text-slate-600'
                        : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-left">
                    {uiSoundOn ? (
                      <Volume2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <VolumeX className="w-4 h-4 shrink-0 text-slate-400" />
                    )}
                    <span>ခလုတ်နှိပ်သံ (Button Sound)</span>
                  </span>

                  <span className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/20">
                      {uiSoundOn ? 'ON' : 'OFF'}
                    </span>
                    <span
                      className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                        uiSoundOn
                          ? 'bg-cyan-500 justify-end'
                          : isLight
                            ? 'bg-slate-300 justify-start'
                            : 'bg-white/20 justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                    </span>
                  </span>
                </button>

                {/* ခလုတ်နှိပ်တုန်ခါမှု (Button Vibration) */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={uiVibrationOn}
                  onClick={() =>
                    onUpdateSettings({
                      uiVibrationEnabled: !uiVibrationOn,
                      buttonVibrationEnabled: !uiVibrationOn,
                    })
                  }
                  className={`w-full min-h-[52px] px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 transition-all ${
                    uiVibrationOn
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                      : isLight
                        ? 'bg-slate-100 border-slate-200 text-slate-600'
                        : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-left">
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>ခလုတ်နှိပ်တုန်ခါမှု (Button Vibration)</span>
                  </span>

                  <span className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/20">
                      {uiVibrationOn ? 'ON' : 'OFF'}
                    </span>
                    <span
                      className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                        uiVibrationOn
                          ? 'bg-emerald-500 justify-end'
                          : isLight
                            ? 'bg-slate-300 justify-start'
                            : 'bg-white/20 justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                    </span>
                  </span>
                </button>
              </div>
            </div>

            {/* Alarm & Sound Controls */}
            <div className={`rounded-2xl p-4 border space-y-3.5 ${themePalette.surfaceSubtle}`}>
              <div className="flex items-center justify-between">
                <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${themePalette.accentText}`}>
                  <BellRing className="w-3.5 h-3.5" />
                  {lang === 'my' ? 'အချိန်ပြည့် အချက်ပေးသံ (Timer Alarm)' : 'Timer Alarm Controls'}
                </h4>
                {onTestAlarm && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => onTestAlarm(settings.alarmTone)}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${themePalette.accentSoftBtn}`}
                  >
                    <Music className="w-3.5 h-3.5" />
                    {lang === 'my' ? 'အသံစမ်းသပ်ရန်' : 'Test Alarm'}
                  </motion.button>
                )}
              </div>

              {/* Sound & Vibration Toggles */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                  className={`min-h-[46px] px-3 rounded-xl border text-xs font-bold flex items-center justify-between transition-all ${
                    settings.soundEnabled
                      ? themePalette.accentSoftActive
                      : isLight
                        ? 'bg-slate-100 border-slate-200 text-slate-500'
                        : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {settings.soundEnabled ? (
                      <Volume2 className="w-4 h-4" />
                    ) : (
                      <VolumeX className="w-4 h-4" />
                    )}
                    <span>{lang === 'my' ? 'အချက်ပေးသံ' : 'Alarm Sound'}</span>
                  </span>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/20">
                    {settings.soundEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ vibrationEnabled: !settings.vibrationEnabled })
                  }
                  className={`min-h-[46px] px-3 rounded-xl border text-xs font-bold flex items-center justify-between transition-all ${
                    settings.vibrationEnabled
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                      : isLight
                        ? 'bg-slate-100 border-slate-200 text-slate-500'
                        : 'bg-white/5 border-white/10 text-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4" />
                    <span>{lang === 'my' ? 'တုန်ခါမှု' : 'Alarm Vibration'}</span>
                  </span>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-black/20">
                    {settings.vibrationEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              {/* Alarm Volume Slider (0% - 100%, Default 100%) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="alarm-volume-slider"
                    className="font-semibold text-slate-300 flex items-center gap-1.5"
                  >
                    <Volume2 className={`w-3.5 h-3.5 ${themePalette.accentText}`} />
                    <span>
                      {lang === 'my' ? 'အချက်ပေးသံ အတိုးအကျယ် (Volume)' : 'Alarm Volume'}
                    </span>
                  </label>
                  <span className={`font-mono font-extrabold tabular-nums ${themePalette.accentText}`}>
                    {Math.round((settings.soundVolume ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  id="alarm-volume-slider"
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume ?? 1}
                  onChange={(e) =>
                    onUpdateSettings({
                      soundVolume: Math.max(0.1, Math.min(1, Number(e.target.value) || 1)),
                    })
                  }
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-cyan-400 bg-white/15"
                />
              </div>

              {/* 3 Alarm Tone Choices */}
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1.5">
                  {lang === 'my' ? 'အချက်ပေးသံ ရွေးချယ်ရန် (၃ မျိုး)' : 'Alarm Tone (3 Web Audio Tones)'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {ALARM_TONE_OPTIONS.map((tone) => {
                    const isSelected = settings.alarmTone === tone.id;
                    return (
                      <button
                        key={tone.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ alarmTone: tone.id });
                          onTestAlarm?.(tone.id);
                        }}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-bold flex flex-col items-center justify-center text-center transition-all ${
                          isSelected
                            ? themePalette.accentSolidBtn
                            : isLight
                              ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span className="truncate max-w-full">{tone.labelEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Hourly Rates Grid */}
            <div>
              <h4 className={`text-xs font-bold uppercase tracking-wider mb-2.5 ${themePalette.accentText}`}>
                {lang === 'my' ? 'တစ်နာရီ နှုန်းထားများ (MMK)' : 'Hourly & Game Rates (MMK)'}
              </h4>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'ps4Rate', label: 'PS4 / hr' },
                  { key: 'ps5Rate', label: 'PS5 / hr' },
                  { key: 'computerRate', label: 'PC / hr' },
                  { key: 'poolSmallRate', label: 'Pool Small / hr' },
                  { key: 'poolLargeRate', label: 'Pool Large / hr' },
                  { key: 'poolGameRate', label: 'Pool Per Game' },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="text-[11px] text-slate-400 block mb-1">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={settings[field.key as keyof TimerSettings] as number}
                      onChange={(e) =>
                        onUpdateSettings({
                          [field.key]: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className={`w-full min-h-[42px] px-3 rounded-xl border font-mono tabular-nums text-sm outline-none ${themePalette.surfaceInput}`}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Theme Palette Selection */}
            <div>
              <h4 className={`text-xs font-bold uppercase tracking-wider mb-2 ${themePalette.accentText}`}>
                {lang === 'my' ? 'အရောင် ဒီဇိုင်း' : 'Color Theme'}
              </h4>
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { id: 'dark', label: 'OLED Dark' },
                    { id: 'light', label: 'Light' },
                    { id: 'emerald', label: 'Emerald' },
                    { id: 'ocean', label: 'Ocean' },
                  ] as { id: ThemeMode; label: string }[]
                ).map((t) => {
                  const optionPalette = THEME_PALETTES[t.id];
                  const isSelected = settings.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdateSettings({ theme: t.id })}
                      className={`min-h-[40px] rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 ${
                        isSelected
                          ? optionPalette.accentSolidBtn
                          : isLight
                            ? 'bg-slate-100 border-slate-200 text-slate-700'
                            : 'bg-white/5 border-white/10 text-slate-300'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isSelected ? 'bg-current' : optionPalette.swatchDot
                        }`}
                      />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Timer Countdown Presets Manager */}
            <div>
              <h4 className={`text-xs font-bold uppercase tracking-wider mb-2 ${themePalette.accentText}`}>
                {lang === 'my' ? 'အချိန်သတ်မှတ်ချက်များ (Presets)' : 'Countdown Presets'}
              </h4>
              <div className="flex flex-wrap gap-2 mb-3">
                {presets.map((p) => (
                  <span
                    key={p.id}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                      isLight
                        ? 'bg-slate-100 border-slate-200 text-slate-700'
                        : 'bg-white/5 border-white/10 text-slate-200'
                    }`}
                  >
                    {p.label}
                    {presets.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemovePreset(p.id)}
                        className="text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              <form onSubmit={handleAddPreset} className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder={lang === 'my' ? 'အမည် (ဥပမာ 45 Min)' : 'Label (e.g. 45m)'}
                  value={presetLabel}
                  onChange={(e) => setPresetLabel(e.target.value)}
                  className={`col-span-5 min-h-[42px] px-3 rounded-xl border text-xs outline-none ${themePalette.surfaceInput}`}
                />
                <input
                  type="number"
                  min={1}
                  placeholder={lang === 'my' ? 'မိနစ်' : 'Minutes'}
                  value={presetMinutes}
                  onChange={(e) => setPresetMinutes(e.target.value)}
                  className={`col-span-4 min-h-[42px] px-3 rounded-xl border text-xs font-mono outline-none ${themePalette.surfaceInput}`}
                />
                <button
                  type="submit"
                  className={`col-span-3 min-h-[42px] rounded-xl font-bold text-xs ${themePalette.accentSolidBtn}`}
                >
                  + {lang === 'my' ? 'ထည့်' : 'Add'}
                </button>
              </form>
            </div>

            {/* Data Backup & Restore */}
            {(onExportBackup || onImportBackup) && (
              <div className={`rounded-2xl p-4 border space-y-3 ${themePalette.surfaceSubtle}`}>
                <div className="flex items-center justify-between">
                  <h4
                    className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${themePalette.accentText}`}
                  >
                    <Database className="w-3.5 h-3.5" />
                    {lang === 'my' ? 'Backup & Restore' : 'Backup & Restore'}
                  </h4>
                </div>

                {backupStatus && (
                  <div
                    className={`p-2.5 rounded-xl border text-xs font-bold ${
                      backupStatus.type === 'success'
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {backupStatus.message}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {onExportBackup && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => {
                        onExportBackup();
                        setBackupStatus({
                          type: 'success',
                          message:
                            lang === 'my'
                              ? 'Backup သိမ်းဆည်းပြီးပါပြီ!'
                              : 'Backup saved successfully!',
                        });
                      }}
                      className={`min-h-[44px] px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 ${themePalette.accentSoftBtn}`}
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Backup သိမ်းမည် (Save Backup)</span>
                    </motion.button>
                  )}

                  {onImportBackup && (
                    <>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setBackupStatus(null);
                          const res = await onImportBackup(file, 'replace');
                          if (res.cancelled) return;
                          if (!res.ok) {
                            setBackupStatus({
                              type: 'error',
                              message:
                                res.error ??
                                (lang === 'my'
                                  ? 'Backup ဖိုင် မှားယွင်းနေပါသည်။'
                                  : 'Could not restore backup file.'),
                            });
                          } else {
                            setBackupStatus({
                              type: 'success',
                              message:
                                lang === 'my'
                                  ? 'Backup အောင်မြင်စွာ ပြန်ထည့်ပြီးပါပြီ!'
                                  : 'Backup restored successfully!',
                            });
                          }
                        }}
                      />
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => fileInputRef.current?.click()}
                        className={`min-h-[44px] px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1.5 ${
                          isLight
                            ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                            : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5 shrink-0" />
                        <span>Backup ပြန်ထည့်မည် (Restore Backup)</span>
                      </motion.button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* PWA Version Stamp & Manual Check for Update */}
            <div
              className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${themePalette.surfaceSubtle}`}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold">
                  {lang === 'my' ? 'App ဗားရှင်း (PWA Update)' : 'App Version & Updates'}
                </p>
                <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                  v2.1-scroll-fix • Build {buildStamp}
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                disabled={isCheckingUpdate}
                onClick={() => {
                  void handleCheckForUpdate();
                }}
                className={`min-h-[38px] px-3.5 rounded-xl font-bold text-xs border flex items-center gap-1.5 shrink-0 ${themePalette.accentSoftBtn}`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isCheckingUpdate ? 'animate-spin' : ''}`}
                />
                <span>
                  {isCheckingUpdate
                    ? lang === 'my'
                      ? 'စစ်ဆေးနေသည်...'
                      : 'Updating...'
                    : lang === 'my'
                      ? 'Check for Update'
                      : 'Check for Update'}
                </span>
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface AddProductFormProps {
  isLight: boolean;
  theme?: ThemeMode;
  lang: 'my' | 'en';
  onAddProduct: (name: string, price: number, category: ProductCategory) => void;
}

export function AddProductForm({
  isLight: _isLight,
  theme = 'dark',
  lang,
  onAddProduct,
}: AddProductFormProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<ProductCategory>('DRINKS');
  const themePalette = THEME_PALETTES[theme] ?? THEME_PALETTES.dark;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = Number(price);
    if (!name.trim() || !Number.isFinite(numPrice) || numPrice <= 0) return;
    onAddProduct(name.trim(), numPrice, category);
    setName('');
    setPrice('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl backdrop-blur-md border p-4 space-y-3 ${themePalette.surfaceCard}`}
    >
      <h3 className="text-sm font-bold flex items-center gap-2">
        <Plus className={`w-4 h-4 ${themePalette.accentText}`} />
        {lang === 'my' ? 'ပစ္စည်းအသစ် ထည့်သွင်းရန်' : 'Add New Menu Item'}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={lang === 'my' ? 'ပစ္စည်းအမည်' : 'Item Name'}
          className={`min-h-[44px] px-3.5 rounded-xl border text-sm outline-none ${themePalette.surfaceInput}`}
        />
        <input
          type="number"
          min={0}
          step={100}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder={lang === 'my' ? 'ဈေးနှုန်း (MMK)' : 'Price (MMK)'}
          className={`min-h-[44px] px-3.5 rounded-xl border font-mono text-sm outline-none ${themePalette.surfaceInput}`}
        />
        <div className="flex gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProductCategory)}
            className={`flex-1 min-h-[44px] px-3 rounded-xl border text-xs font-semibold outline-none ${themePalette.surfaceInput}`}
          >
            {POS_CATEGORIES.filter((c) => c.id !== 'ALL').map((c) => (
              <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                {lang === 'my' ? c.labelMy : c.labelEn}
              </option>
            ))}
          </select>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.94 }}
            className={`min-h-[44px] px-4 rounded-xl font-bold text-xs shrink-0 ${themePalette.accentSolidBtn}`}
          >
            {lang === 'my' ? 'ထည့်မည်' : 'Add'}
          </motion.button>
        </div>
      </div>
    </form>
  );
}
