import { motion } from 'framer-motion';
import clsx from 'clsx';

interface HealthPulseProps {
  score: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

function getScoreColor(score: number): { ring: string; text: string; glow: string; bg: string } {
  if (score >= 90) return { ring: '#22c55e', text: 'text-green-400', glow: 'shadow-green-500/30', bg: 'bg-green-500/10' };
  if (score >= 80) return { ring: '#34d399', text: 'text-emerald-400', glow: 'shadow-emerald-500/30', bg: 'bg-emerald-500/10' };
  if (score >= 70) return { ring: '#fbbf24', text: 'text-yellow-400', glow: 'shadow-yellow-500/30', bg: 'bg-yellow-500/10' };
  if (score >= 60) return { ring: '#f97316', text: 'text-orange-400', glow: 'shadow-orange-500/30', bg: 'bg-orange-500/10' };
  return { ring: '#ef4444', text: 'text-red-400', glow: 'shadow-red-500/30', bg: 'bg-red-500/10' };
}

function getScoreLabel(score: number): string {
  if (score >= 90) return 'Excellent';
  if (score >= 80) return 'Good';
  if (score >= 70) return 'Fair';
  if (score >= 60) return 'Poor';
  return 'Critical';
}

const sizes = {
  sm: { outer: 48, inner: 40, stroke: 3, text: 'text-xs', radius: 17 },
  md: { outer: 64, inner: 54, stroke: 4, text: 'text-sm', radius: 23 },
  lg: { outer: 80, inner: 68, stroke: 5, text: 'text-lg', radius: 29 },
};

export default function HealthPulse({ score, label, size = 'md', showLabel = true, className }: HealthPulseProps) {
  const config = getScoreColor(score);
  const sizeConfig = sizes[size];
  const circumference = 2 * Math.PI * sizeConfig.radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className={clsx('flex flex-col items-center gap-1.5', className)}>
      <div className="relative" style={{ width: sizeConfig.outer, height: sizeConfig.outer }}>
        <div className={clsx('absolute inset-0 rounded-full animate-pulse-ring opacity-20', config.bg)} style={{ animationDuration: '3s' }} />

        <svg
          className="w-full h-full -rotate-90"
          viewBox={`0 0 ${sizeConfig.outer} ${sizeConfig.outer}`}
        >
          <circle
            cx={sizeConfig.outer / 2}
            cy={sizeConfig.outer / 2}
            r={sizeConfig.radius}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth={sizeConfig.stroke}
          />
          <motion.circle
            cx={sizeConfig.outer / 2}
            cy={sizeConfig.outer / 2}
            r={sizeConfig.radius}
            fill="none"
            stroke={config.ring}
            strokeWidth={sizeConfig.stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            style={{ filter: `drop-shadow(0 0 6px ${config.ring}40)` }}
          />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center">
          <motion.span
            key={score}
            initial={{ scale: 1.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={clsx('font-bold tabular-nums', sizeConfig.text, config.text)}
          >
            {Math.round(score)}
          </motion.span>
        </div>
      </div>

      {showLabel && (
        <div className="text-center">
          {label && <div className="text-[10px] text-dark-400 font-medium">{label}</div>}
          <div className={clsx('text-[10px] font-semibold', config.text)}>{getScoreLabel(score)}</div>
        </div>
      )}
    </div>
  );
}
