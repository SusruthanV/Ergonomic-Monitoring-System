import { motion } from 'framer-motion';
import { Eye, EyeOff, Activity, AlertTriangle } from 'lucide-react';
import type { EyeBlinkData } from '../types';
import clsx from 'clsx';
import { useI18n } from '../i18n';

interface EyeBlinkScoreCardProps {
  blinkData: EyeBlinkData | null;
  score: number;
}

export default function EyeBlinkScoreCard({ blinkData, score }: EyeBlinkScoreCardProps) {
  const { t } = useI18n();
  if (!blinkData) {
    return (
      <div className="glass-card">
        <div className="skeleton h-6 w-40 mb-4" />
        <div className="skeleton h-32 w-full" />
      </div>
    );
  }

  const idealRateMin = 15;
  const idealRateMax = 20;
  const isLowBlinkRate = blinkData.blink_rate < idealRateMin;
  const isHighBlinkRate = blinkData.blink_rate > idealRateMax;
  const blinkStatus = isLowBlinkRate
    ? t('cards.eyeBlink.tooLow')
    : isHighBlinkRate
    ? t('cards.eyeBlink.tooHigh')
    : t('cards.eyeBlink.ideal');
  const blinkStatusColor = isLowBlinkRate || isHighBlinkRate ? 'text-red-400' : 'text-secondary-400';

  const earPct = (blinkData.ear_value * 100).toFixed(1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center">
            <Eye className="w-5 h-5 text-primary-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-dark-50">{t('cards.eyeBlink.title')}</h3>
            <p className="text-xs text-dark-400">{t('cards.eyeBlink.subtitle')}</p>
          </div>
        </div>
        <div className="text-right">
          <motion.div
            key={score}
            initial={{ scale: 1.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-2xl font-bold text-dark-50"
          >
            {score.toFixed(0)}
          </motion.div>
          <span className="text-xs text-dark-400">/100</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="glass rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Activity className="w-3 h-3 text-primary-400" />
            <span className="text-xs text-dark-400">{t('cards.eyeBlink.blinkRate')}</span>
          </div>
          <div className="text-lg font-bold text-dark-50">
            {blinkData.blink_rate.toFixed(1)}
            <span className="text-xs text-dark-400 font-normal ml-1">{t('cards.eyeBlink.perMin')}</span>
          </div>
          <span className={clsx('text-xs font-medium', blinkStatusColor)}>
            {blinkStatus}
          </span>
        </div>
        <div className="glass rounded-xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <EyeOff className="w-3 h-3 text-primary-400" />
            <span className="text-xs text-dark-400">EAR</span>
          </div>
          <div className="text-lg font-bold text-dark-50">{earPct}%</div>
          <span className="text-xs text-dark-400">
            {blinkData.is_blink ? t('cards.eyeBlink.blinking') : t('cards.eyeBlink.open')}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-dark-800/50 mb-3">
        <span className="text-xs text-dark-400">{t('cards.eyeBlink.totalBlinks')}</span>
        <span className="text-sm font-semibold text-dark-50">{blinkData.total_blinks}</span>
      </div>

      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-dark-400">{t('cards.eyeBlink.blinkRateZone')}</span>
          <span className={clsx('text-xs font-medium', blinkStatusColor)}>{blinkStatus}</span>
        </div>
        <div className="h-2 bg-dark-800 rounded-full overflow-hidden relative">
          <div
            className="absolute top-0 bottom-0 bg-secondary-500/20 border-x border-secondary-500/40 rounded"
            style={{ left: `${(idealRateMin / 30) * 100}%`, right: `${100 - (idealRateMax / 30) * 100}%` }}
          />
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${(blinkData.blink_rate / 30) * 100}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={clsx(
              'h-full rounded-full',
              isLowBlinkRate || isHighBlinkRate
                ? 'bg-gradient-to-r from-red-500 to-red-400'
                : 'bg-gradient-to-r from-secondary-500 to-emerald-400'
            )}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-dark-400">0</span>
          <span className="text-[10px] text-dark-400">{t('cards.eyeBlink.maxRate')}</span>
        </div>
      </div>

      {isLowBlinkRate && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-accent-500/10 border border-accent-500/20">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-accent-400" />
          <p className="text-xs text-accent-300">
            {t('cards.eyeBlink.lowWarning')}
          </p>
        </div>
      )}
    </motion.div>
  );
}
