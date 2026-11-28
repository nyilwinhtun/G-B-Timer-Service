import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Disc,
  Gamepad2,
  Minus,
  Monitor,
  Plus,
  Printer,
  Receipt,
  Settings,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { StationCostBreakdown } from '../hooks/useTimer';
import {
  AnyStation,
  GameStationType,
  PoolTableSize,
  PosCategory,
  ProductCategory,
  ProductItem,
  StationCategory,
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

export interface OrderModalProps {
  isOpen: boolean;
  station: AnyStation | null;
  category: StationCategory;
  products: ProductItem[];
  isLight: boolean;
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
  lang,
  onClose,
  onAddOrder,
  onRemoveOrder,
}: OrderModalProps) {
  const [selectedCat, setSelectedCat] = useState<PosCategory>('ALL');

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
            className={`w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-3xl border p-5 overflow-hidden ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-[#070b14]/95 border-white/10 text-white'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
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
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm'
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
                        ? 'bg-cyan-500/10 border-cyan-400/30'
                        : isLight
                          ? 'bg-slate-50 border-slate-200/80'
                          : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-sm truncate">{product.name}</p>
                      <p className="text-xs font-mono tabular-nums text-cyan-400">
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
                        className="w-10 h-10 rounded-xl bg-cyan-500 text-slate-950 font-bold flex items-center justify-center shadow-sm"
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
                className="min-h-[46px] px-6 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950"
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
  lang,
  onClose,
  onConfirmCheckout,
}: CheckoutModalProps) {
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
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-[#070b14]/95 border-white/10 text-white'
            }`}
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
              className={`rounded-2xl p-4 border space-y-3 ${
                isLight
                  ? 'bg-slate-50 border-slate-200'
                  : 'bg-white/5 border-white/10'
              }`}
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
                  <span className="font-mono font-bold tabular-nums text-cyan-400">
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
                <Printer className="w-4 h-4 text-cyan-400" />
                {lang === 'my' ? 'ဘောင်ချာထုတ်မည်' : 'Print & Pay'}
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onConfirmCheckout(category, station.id, false)}
                className="min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20"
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
  lang,
  onClose,
  onAddStation,
}: AddStationModalProps) {
  const [stationKind, setStationKind] = useState<GameStationType | 'pool'>('ps4');
  const [tableSize, setTableSize] = useState<PoolTableSize>('small');
  const [customName, setCustomName] = useState('');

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
            className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border p-5 space-y-4 ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-[#070b14]/95 border-white/10 text-white'
            }`}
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
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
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
                className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm outline-none focus:border-cyan-400 ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-900'
                    : 'bg-white/5 border-white/10 text-white'
                }`}
              />
            </div>

            <motion.button
              type="submit"
              whileTap={{ scale: 0.94 }}
              className="w-full min-h-[48px] rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 shadow-lg shadow-cyan-500/20"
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
}: SettingsModalProps) {
  const [presetMinutes, setPresetMinutes] = useState('');
  const [presetLabel, setPresetLabel] = useState('');
  const lang = settings.lang;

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
            className={`w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border p-5 space-y-5 ${
              isLight
                ? 'bg-white border-slate-200 text-slate-900'
                : 'bg-[#070b14]/95 border-white/10 text-white'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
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

            {/* Shop Name */}
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1.5">
                {lang === 'my' ? 'ဆိုင်အမည်' : 'Shop Name'}
              </label>
              <input
                type="text"
                value={settings.shopName}
                onChange={(e) => onUpdateSettings({ shopName: e.target.value })}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm outline-none focus:border-cyan-400 ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-900'
                    : 'bg-white/5 border-white/10 text-white'
                }`}
              />
            </div>

            {/* Hourly Rates Grid */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2.5">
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
                      className={`w-full min-h-[42px] px-3 rounded-xl border font-mono tabular-nums text-sm outline-none focus:border-cyan-400 ${
                        isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-900'
                          : 'bg-white/5 border-white/10 text-white'
                      }`}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Theme Palette Selection */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2">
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
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: t.id })}
                    className={`min-h-[40px] rounded-xl text-xs font-bold border transition-all ${
                      settings.theme === t.id
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : isLight
                          ? 'bg-slate-100 border-slate-200 text-slate-700'
                          : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Timer Countdown Presets Manager */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2">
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
                  className={`col-span-5 min-h-[42px] px-3 rounded-xl border text-xs outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-200'
                      : 'bg-white/5 border-white/10'
                  }`}
                />
                <input
                  type="number"
                  min={1}
                  placeholder={lang === 'my' ? 'မိနစ်' : 'Minutes'}
                  value={presetMinutes}
                  onChange={(e) => setPresetMinutes(e.target.value)}
                  className={`col-span-4 min-h-[42px] px-3 rounded-xl border text-xs font-mono outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-200'
                      : 'bg-white/5 border-white/10'
                  }`}
                />
                <button
                  type="submit"
                  className="col-span-3 min-h-[42px] rounded-xl font-bold text-xs bg-cyan-500 text-slate-950"
                >
                  + {lang === 'my' ? 'ထည့်' : 'Add'}
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface AddProductFormProps {
  isLight: boolean;
  lang: 'my' | 'en';
  onAddProduct: (name: string, price: number, category: ProductCategory) => void;
}

export function AddProductForm({ isLight, lang, onAddProduct }: AddProductFormProps) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<ProductCategory>('DRINKS');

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
      className={`rounded-2xl backdrop-blur-md border p-4 space-y-3 ${
        isLight ? 'bg-white/90 border-slate-200' : 'bg-white/5 border-white/10'
      }`}
    >
      <h3 className="text-sm font-bold flex items-center gap-2">
        <Plus className="w-4 h-4 text-cyan-400" />
        {lang === 'my' ? 'ပစ္စည်းအသစ် ထည့်သွင်းရန်' : 'Add New Menu Item'}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={lang === 'my' ? 'ပစ္စည်းအမည်' : 'Item Name'}
          className={`min-h-[44px] px-3.5 rounded-xl border text-sm outline-none focus:border-cyan-400 ${
            isLight
              ? 'bg-slate-50 border-slate-200 text-slate-900'
              : 'bg-black/30 border-white/10 text-white'
          }`}
        />
        <input
          type="number"
          min={0}
          step={100}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder={lang === 'my' ? 'ဈေးနှုန်း (MMK)' : 'Price (MMK)'}
          className={`min-h-[44px] px-3.5 rounded-xl border font-mono text-sm outline-none focus:border-cyan-400 ${
            isLight
              ? 'bg-slate-50 border-slate-200 text-slate-900'
              : 'bg-black/30 border-white/10 text-white'
          }`}
        />
        <div className="flex gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProductCategory)}
            className={`flex-1 min-h-[44px] px-3 rounded-xl border text-xs font-semibold outline-none ${
              isLight
                ? 'bg-slate-50 border-slate-200 text-slate-900'
                : 'bg-black/30 border-white/10 text-white'
            }`}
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
            className="min-h-[44px] px-4 rounded-xl font-bold text-xs bg-cyan-500 text-slate-950 shrink-0"
          >
            {lang === 'my' ? 'ထည့်မည်' : 'Add'}
          </motion.button>
        </div>
      </div>
    </form>
  );
}
