import { motion } from 'framer-motion';
import { Award, TrendingUp, Lightbulb, Sparkles, ArrowUpRight } from 'lucide-react';
import type { ScoreData } from '../types';
import AnimatedNumber from './AnimatedNumber';
import clsx from 'clsx';
import { useI18n } from '../i18n';

interface OverallScoreCardProps {
  scores: ScoreData | null;
}

function getGradeColor(grade: string): string {
  const colors: Record<string, string> = {
    'A+': 'from-emerald-400 to-emerald-500',
    'A': 'from-secondary-400 to-secondary-500',
    'B+': 'from-teal-400 to-teal-500',
    'B': 'from-primary-400 to-primary-500',
    'C+': 'from-accent-400 to-yellow-500',
    'C': 'from-orange-400 to-orange-500',
    'D': 'from-red-400 to-red-500',
    'F': 'from-rose-400 to-rose-500',
  };
  return colors[grade] || 'from-dark-400 to-dark-500';
}

function getGradeGlow(grade: string): string {
  const glows: Record<string, string> = {
    'A+': 'shadow-emerald-500/25',
    'A': 'shadow-secondary-500/25',
    'B+': 'shadow-teal-500/25',
    'B': 'shadow-primary-500/25',
    'C+': 'shadow-accent-500/25',
    'C': 'shadow-orange-500/25',
    'D': 'shadow-red-500/25',
    'F': 'shadow-rose-500/25',
  };
  return glows[grade] || 'shadow-dark-500/25';
}

function getScoreColor(score: number): string {
  if (score < 50) return 'text-red-400';
  if (score < 70) return 'text-orange-400';
  if (score < 80) return 'text-yellow-400';
  return 'text-green-400';
}

function getScoreGradient(score: number): { from: string; to: string } {
  if (score < 50) return { from: '#ef4444', to: '#f87171' };
  if (score < 70) return { from: '#f97316', to: '#fb923c' };
  if (score < 80) return { from: '#eab308', to: '#facc15' };
  return { from: '#22c55e', to: '#4ade80' };
}

const circumference = 2 * Math.PI * 70;

export default function OverallScoreCard({ scores }: OverallScoreCardProps) {
  const { t } = useI18n();
  if (!scores) {
    return (
      <div className="glass-card-premium p-8">
        <div className="skeleton h-48 w-48 rounded-full mx-auto mb-4" />
        <div className="skeleton h-6 w-32 mx-auto" />
      </div>
    );
  }

  const grade = scores.grade || 'N/A';
  const score = Math.round(scores.overall);
  const strokeDashoffset = circumference - (score / 100) * circumference;
  const scoreGradient = getScoreGradient(score);

  const subScores = [
    { labelKey: 'cards.overall.posture', value: scores.posture, key: 'posture', color: 'from-blue-500 to-indigo-500', bgColor: 'bg-blue-500' },
    { labelKey: 'cards.overall.eyeBlink', value: scores.eye_blink, key: 'eye_blink', color: 'from-emerald-500 to-teal-500', bgColor: 'bg-emerald-500' },
    { labelKey: 'cards.overall.diseaseRisk', value: scores.disease_risk, key: 'disease_risk', color: 'from-amber-500 to-orange-500', bgColor: 'bg-amber-500' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card-premium p-5"
    >
      <div className="flex items-center gap-5">
        {/* Premium Gauge */}
        <div className="relative w-24 h-24 flex-shrink-0">
          {/* Glow ring */}
          <div className="absolute inset-0 rounded-full opacity-30" style={{
            background: `conic-gradient(from 0deg, ${scoreGradient.from}20, ${scoreGradient.to}15, transparent, ${scoreGradient.from}10)`
          }} />

          <svg className="w-full h-full -rotate-90 relative z-10" viewBox="0 0 160 160">
            {/* Track */}
            <circle
              cx="80"
              cy="80"
              r="70"
              fill="none"
              stroke="rgba(255,255,255,0.04)"
              strokeWidth="8"
            />
            {/* Progress */}
            <motion.circle
              cx="80"
              cy="80"
              r="70"
              fill="none"
              stroke="url(#scoreGradient)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
              style={{ filter: `drop-shadow(0 0 8px ${scoreGradient.from}60)` }}
            />
            {/* Tick marks */}
            {[...Array(12)].map((_, i) => {
              const angle = (i * 30 - 90) * (Math.PI / 180);
              const x1 = 80 + Math.cos(angle) * 62;
              const y1 = 80 + Math.sin(angle) * 62;
              const x2 = 80 + Math.cos(angle) * 58;
              const y2 = 80 + Math.sin(angle) * 58;
              return (
                <line
                  key={i}
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
              );
            })}
            <defs>
              <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={scoreGradient.from} />
                <stop offset="100%" stopColor={scoreGradient.to} />
              </linearGradient>
            </defs>
          </svg>

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
            <motion.span
              key={score}
              initial={{ scale: 1.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className={clsx('text-3xl font-bold', getScoreColor(score))}
            >
              <AnimatedNumber value={score} duration={1.2} />
            </motion.span>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5, type: 'spring', stiffness: 300, damping: 20 }}
              className={clsx(
                'mt-0.5 px-2.5 py-0.5 rounded-full bg-gradient-to-r text-white text-[10px] font-bold shadow-lg',
                getGradeColor(grade),
                getGradeGlow(grade)
              )}
            >
              {grade === 'N/A' ? t('common.notAvailable') : grade}
            </motion.div>
          </div>
        </div>

        {/* Score Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <Award className="w-3.5 h-3.5 text-primary-400" />
            </div>
            <h2 className="text-sm font-semibold text-dark-50">{t('cards.overall.title')}</h2>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {subScores.map((sub) => (
              <motion.div
                key={sub.key}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="rounded-xl p-2.5 bg-white/[0.03] border border-white/[0.05]"
              >
                <div className="text-[10px] text-dark-400 mb-1 font-medium">{t(sub.labelKey)}</div>
                <div className="text-base font-bold text-dark-50">
                  <AnimatedNumber value={sub.value} decimals={0} duration={1} />
                </div>
                <div className="mt-1.5 h-1.5 bg-dark-800/80 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${sub.value}%` }}
                    transition={{ duration: 1, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    className={clsx('h-full rounded-full bg-gradient-to-r', sub.color)}
                    style={{ boxShadow: `0 0 8px ${sub.bgColor}40` }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommendations */}
      {scores.recommendations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-4 rounded-xl p-3.5 bg-white/[0.02] border border-white/[0.04]"
        >
          <div className="flex items-center gap-2 mb-2.5">
            <div className="w-6 h-6 rounded-lg bg-accent-500/10 flex items-center justify-center">
              <Lightbulb className="w-3 h-3 text-accent-400" />
            </div>
            <span className="text-xs font-semibold text-accent-300">{t('cards.recommendations')}</span>
          </div>
          <div className="space-y-1.5 max-h-16 overflow-y-auto">
            {scores.recommendations.map((rec, i) => (
              <div key={i} className="flex items-start gap-2 text-[11px] text-dark-300">
                <ArrowUpRight className="w-3 h-3 mt-0.5 text-primary-400 flex-shrink-0" />
                {rec}
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
