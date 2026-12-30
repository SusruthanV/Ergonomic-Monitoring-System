import { motion } from 'framer-motion';
import clsx from 'clsx';
import { useI18n } from '../i18n';

interface PostureVisualizerProps {
  angles: { neck: number; shoulder: number; spine: number };
}

function angleColor(value: number): string {
  if (value < 15) return 'stroke-emerald-400';
  if (value < 30) return 'stroke-amber-400';
  return 'stroke-red-400';
}

function angleColorHex(value: number): string {
  if (value < 15) return '#34d399';
  if (value < 30) return '#fbbf24';
  return '#f87171';
}

function angleGlow(value: number): string {
  if (value < 15) return 'drop-shadow-[0_0_6px_rgba(52,211,153,0.6)]';
  if (value < 30) return 'drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]';
  return 'drop-shadow-[0_0_6px_rgba(248,113,113,0.6)]';
}

function angleBg(value: number): string {
  if (value < 15) return 'bg-emerald-500/10 border-emerald-500/20';
  if (value < 30) return 'bg-amber-500/10 border-amber-500/20';
  return 'bg-red-500/10 border-red-500/20';
}

function angleText(value: number): string {
  if (value < 15) return 'text-emerald-400';
  if (value < 30) return 'text-amber-400';
  return 'text-red-400';
}

export default function PostureVisualizer({ angles }: PostureVisualizerProps) {
  const { t } = useI18n();
  const neckRad = (angles.neck * Math.PI) / 180;
  const shoulderRad = (angles.shoulder * Math.PI) / 180;
  const spineRad = (angles.spine * Math.PI) / 180;

  const headX = 150;
  const headY = 40;
  const neckX = 150 + Math.sin(neckRad) * 30;
  const neckY = 80 + Math.cos(neckRad) * 10;
  const shoulderLX = 100 - Math.cos(shoulderRad) * 20;
  const shoulderRX = 200 + Math.cos(shoulderRad) * 20;
  const shoulderY = 120;
  const spineX = 150 + Math.sin(spineRad) * 15;
  const spineY = 180;
  const hipX = 150;
  const hipY = 220;

  return (
    <div className="glass-card-premium flex flex-col items-center">
      <h3 className="text-sm font-semibold text-dark-50 mb-4">{t('analysis.postureVisualizer.title')}</h3>
      <svg viewBox="0 0 300 260" className="w-full max-w-[200px] h-auto">
        {/* Background grid */}
        <defs>
          <pattern id="posture-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="300" height="260" fill="url(#posture-grid)" />

        {/* Spine */}
        <g className={clsx(angleGlow(angles.spine))}>
          <motion.line
            x1={150}
            y1={80}
            x2={spineX}
            y2={spineY}
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="2"
          />
          <motion.line
            x1={spineX}
            y1={spineY}
            x2={hipX}
            y2={hipY}
            initial={{ x2: 150, y2: 220 }}
            animate={{ x2: spineX, y2: spineY }}
            className={clsx('stroke-[3]', angleColor(angles.spine))}
            strokeLinecap="round"
          />
        </g>

        {/* Shoulders */}
        <g className={clsx(angleGlow(angles.shoulder))}>
          <motion.line
            x1={shoulderLX}
            y1={shoulderY}
            x2={shoulderRX}
            y2={shoulderY}
            initial={{ x1: 100, x2: 200 }}
            animate={{ x1: shoulderLX, x2: shoulderRX }}
            className={clsx('stroke-[3]', angleColor(angles.shoulder))}
            strokeLinecap="round"
          />
        </g>

        {/* Neck */}
        <g className={clsx(angleGlow(angles.neck))}>
          <motion.line
            x1={neckX}
            y1={neckY}
            x2={150}
            y2={80}
            initial={{ x1: 150, y1: 80 }}
            animate={{ x1: neckX, y1: neckY }}
            className={clsx('stroke-[3]', angleColor(angles.neck))}
            strokeLinecap="round"
          />
        </g>

        {/* Head */}
        <motion.circle
          cx={150}
          cy={40}
          r="20"
          fill="url(#head-gradient)"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1.5"
        />
        <defs>
          <radialGradient id="head-gradient">
            <stop offset="0%" stopColor="rgba(99,102,241,0.15)" />
            <stop offset="100%" stopColor="rgba(99,102,241,0.05)" />
          </radialGradient>
        </defs>
        <motion.circle
          cx={150}
          cy={40}
          r="8"
          className="fill-primary-400/20"
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Joints */}
        <motion.circle cx={shoulderLX} cy={shoulderY} r="5" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <motion.circle cx={shoulderRX} cy={shoulderY} r="5" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
        <motion.circle cx={hipX} cy={hipY} r="5" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />

        {/* Angle labels */}
        {angles.neck > 5 && (
          <motion.text
            x={185}
            y={70}
            className="text-[9px] font-bold"
            fill={angleColorHex(angles.neck)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {angles.neck.toFixed(1)}°
          </motion.text>
        )}
        {angles.shoulder > 5 && (
          <motion.text
            x={215}
            y={125}
            className="text-[9px] font-bold"
            fill={angleColorHex(angles.shoulder)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {angles.shoulder.toFixed(1)}°
          </motion.text>
        )}
        {angles.spine > 5 && (
          <motion.text
            x={170}
            y={195}
            className="text-[9px] font-bold"
            fill={angleColorHex(angles.spine)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {angles.spine.toFixed(1)}°
          </motion.text>
        )}
      </svg>

      {/* Angle badges */}
      <div className="flex gap-2 mt-4">
        {[
          { label: t('analysis.postureVisualizer.neck'), value: angles.neck },
          { label: t('analysis.postureVisualizer.shoulder'), value: angles.shoulder },
          { label: t('analysis.postureVisualizer.spine'), value: angles.spine },
        ].map((a) => (
          <div
            key={a.label}
            className={clsx(
              'px-2.5 py-1.5 rounded-lg border text-[10px] font-semibold flex items-center gap-1.5',
              angleBg(a.value)
            )}
          >
            <div
              className={clsx(
                'w-1.5 h-1.5 rounded-full',
                a.value < 15 ? 'bg-emerald-400' : a.value < 30 ? 'bg-amber-400' : 'bg-red-400'
              )}
            />
            <span className={angleText(a.value)}>{a.label}: {a.value.toFixed(1)}°</span>
          </div>
        ))}
      </div>
    </div>
  );
}
