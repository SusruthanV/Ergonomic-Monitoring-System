import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle, AlertCircle, Target } from 'lucide-react';
import type { PostureData } from '../types';
import clsx from 'clsx';
import { useI18n } from '../i18n';

interface PostureScoreCardProps {
  posture: PostureData | null;
  score: number;
}

function angleColor(value: number, good: boolean): string {
  if (good) return 'bg-gradient-to-r from-secondary-500 to-emerald-400';
  if (value > 30) return 'bg-gradient-to-r from-red-500 to-red-400';
  return 'bg-gradient-to-r from-accent-500 to-orange-400';
}

function scoreColor(score: number): string {
  if (score < 50) return 'text-red-400';
  if (score < 70) return 'text-orange-400';
  if (score < 80) return 'text-yellow-400';
  return 'text-green-400';
}

function scoreBgColor(score: number): string {
  if (score < 50) return 'bg-red-500/10';
  if (score < 70) return 'bg-orange-500/10';
  if (score < 80) return 'bg-yellow-500/10';
  return 'bg-green-500/10';
}

function angleLabelKey(value: number, good: boolean): string {
  if (good) return 'cards.status.good';
  if (value > 30) return 'cards.status.poor';
  return 'cards.status.warning';
}

function angleTextColor(value: number, good: boolean): string {
  if (good) return 'text-secondary-400';
  if (value > 30) return 'text-red-400';
  return 'text-accent-400';
}

export default function PostureScoreCard({ posture, score }: PostureScoreCardProps) {
  const { t } = useI18n();
  if (!posture) {
    return (
      <div className="glass-card">
        <div className="skeleton h-6 w-40 mb-4" />
        <div className="skeleton h-32 w-full" />
      </div>
    );
  }

  const StatusIcon = posture.is_good_posture
    ? CheckCircle
    : posture.neck_angle > 30 || posture.shoulder_angle > 30 || posture.spine_angle > 30
    ? AlertCircle
    : AlertTriangle;

  const statusColor = posture.is_good_posture
    ? 'text-secondary-400'
    : 'text-accent-400';

  const angles = [
    { labelKey: 'cards.posture.neckAngle', value: posture.neck_angle, key: 'neck' },
    { labelKey: 'cards.posture.shoulderAngle', value: posture.shoulder_angle, key: 'shoulder' },
    { labelKey: 'cards.posture.spineAngle', value: posture.spine_angle, key: 'spine' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center">
            <Target className="w-5 h-5 text-primary-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-dark-50">{t('cards.posture.title')}</h3>
            <p className="text-xs text-dark-400">{t('cards.posture.subtitle')}</p>
          </div>
        </div>
        <div className={clsx('text-right px-3 py-1 rounded-xl', scoreBgColor(score))}>
          <motion.div
            key={score}
            initial={{ scale: 1.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={clsx('text-2xl font-bold', scoreColor(score))}
          >
            {score.toFixed(0)}
          </motion.div>
          <span className="text-xs text-dark-400">/100</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        {angles.map((angle) => {
          const isGood = posture.is_good_posture;
          const pct = Math.min(angle.value / 45, 1) * 100;
          return (
            <div key={angle.key} className="p-3 rounded-xl bg-dark-800/50 flex flex-col justify-between min-h-[90px]">
              <div>
                <span className="text-xs text-dark-400 block mb-1">{t(angle.labelKey)}</span>
                <span className={clsx('text-lg font-bold', angleTextColor(angle.value, isGood))}>
                  {angle.value.toFixed(1)}°
                </span>
                <span className={clsx('text-[10px] font-medium ml-1.5', angleTextColor(angle.value, isGood))}>
                  {t(angleLabelKey(angle.value, isGood))}
                </span>
              </div>
              <div className="h-2 bg-dark-900 rounded-full overflow-hidden mt-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={clsx('h-full rounded-full', angleColor(angle.value, isGood))}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-dark-800/50">
        <StatusIcon className={clsx('w-4 h-4 mt-0.5 flex-shrink-0', statusColor)} />
        <p className="text-xs text-dark-300">{posture.feedback}</p>
      </div>
    </motion.div>
  );
}
