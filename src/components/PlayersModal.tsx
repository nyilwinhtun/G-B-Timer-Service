import { AnimatePresence, motion } from 'framer-motion';
import { Users, X } from 'lucide-react';
import {
  PlayersTimeBankView,
  PlayersTimeBankViewProps,
} from './PlayersTimeBankView';
import { THEME_PALETTES } from '../types/timer';

export interface PlayersModalProps extends PlayersTimeBankViewProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PlayersModal({
  isOpen,
  onClose,
  ...viewProps
}: PlayersModalProps) {
  const themePalette = THEME_PALETTES[viewProps.theme] ?? THEME_PALETTES.dark;
  const { lang } = viewProps;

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
            className={`w-full sm:max-w-4xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl border p-4 sm:p-6 overflow-hidden ${themePalette.surfaceModal}`}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center ${themePalette.accentSoftBtn}`}
                >
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base">
                    {lang === 'my'
                      ? 'ပုံမှန်ကစားသမားများ (Players / Members)'
                      : 'Players / Members Management'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {lang === 'my'
                      ? 'ကြိုတင်အချိန်ဝယ်ထားသော ကစားသမားများ စီမံခန့်ခွဲရန်'
                      : 'Manage regular players, flexible time bank balances, and history logs'}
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

            <div className="flex-1 overflow-y-auto pr-1">
              <PlayersTimeBankView {...viewProps} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default PlayersModal;
