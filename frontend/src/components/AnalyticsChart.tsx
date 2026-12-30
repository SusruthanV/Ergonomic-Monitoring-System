import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { TrendData } from '../types';
import { formatISTDateOnly } from '../utils/dates';
import { useI18n } from '../i18n';
import clsx from 'clsx';

type TrendValueKey = Exclude<keyof TrendData, 'date'>;

interface AnalyticsChartProps {
  data: TrendData[];
  dataKey: TrendValueKey;
  color: string;
  title: string;
  unit?: string;
  showRangeSelector?: boolean;
}

const timeRanges = [7, 14, 30];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card-premium px-4 py-3 shadow-2xl !p-3" role="tooltip">
      <p className="text-[11px] text-dark-400 mb-1 font-medium">{label}</p>
      <p className="text-base font-bold text-dark-50">
        {parseFloat(payload[0].value).toFixed(1)}
      </p>
    </div>
  );
};

function formatDate(dateStr: string): string {
  return formatISTDateOnly(dateStr);
}

export default function AnalyticsChart({
  data,
  dataKey,
  color,
  title,
  unit = '',
  showRangeSelector = true,
}: AnalyticsChartProps) {
  const { t } = useI18n();
  const [range, setRange] = useState(7);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const chartRef = useRef<HTMLDivElement>(null);

  const filteredData = data.slice(-range);
  const maxValue = Math.max(...filteredData.map(d => Number(d[dataKey]) || 0), 100);
  const yDomain = [0, Math.max(100, Math.ceil(maxValue / 10) * 10)];

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (filteredData.length === 0) return;
    const maxIndex = filteredData.length - 1;
    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        setFocusedIndex(prev => Math.max(0, prev - 1));
        break;
      case 'ArrowRight':
        e.preventDefault();
        setFocusedIndex(prev => Math.min(maxIndex, prev + 1));
        break;
      case 'Home':
        e.preventDefault();
        setFocusedIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setFocusedIndex(maxIndex);
        break;
      case 'Escape':
        setFocusedIndex(-1);
        break;
    }
  };

  const currentPoint = focusedIndex >= 0 ? filteredData[focusedIndex] : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="glass-card-premium"
      ref={chartRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onBlur={() => setFocusedIndex(-1)}
      role="img"
      aria-label={t('analysis.chart.ariaLabel', { title, count: filteredData.length })}
      aria-roledescription={t('analysis.chart.roleDescription')}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-dark-50">{title}</h3>
        {showRangeSelector && (
          <div className="flex gap-1 bg-white/[0.03] rounded-lg p-0.5 border border-white/[0.04]" role="group" aria-label={t('analysis.chart.timeRange')}>
            {timeRanges.map((days) => (
              <button
                key={days}
                onClick={() => setRange(days)}
                className={clsx(
                  'px-3 py-1.5 rounded-md text-xs font-semibold transition-all duration-300',
                  range === days
                    ? 'bg-gradient-to-r from-primary-500/20 to-violet-500/15 text-primary-300 shadow-lg shadow-primary-500/10 border border-primary-500/15'
                    : 'text-dark-400 hover:text-dark-200 hover:bg-white/[0.04]'
                )}
                aria-pressed={range === days}
              >
                {t('analysis.chart.range', { days })}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="h-64 relative">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={filteredData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
            <defs>
              <linearGradient id={`gradient-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.25} />
                <stop offset="50%" stopColor={color} stopOpacity={0.08} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              dataKey="date"
              tickFormatter={formatDate}
              tick={{ fontSize: 10, fill: 'rgba(148,163,184,0.6)' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={yDomain}
              tick={{ fontSize: 10, fill: 'rgba(148,163,184,0.6)' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2.5}
              fill={`url(#gradient-${dataKey})`}
              animationDuration={1200}
              animationEasing="ease-out"
              dot={false}
              activeDot={{
                r: 5,
                fill: color,
                stroke: 'rgba(0,0,0,0.3)',
                strokeWidth: 2,
                style: { filter: `drop-shadow(0 0 6px ${color}60)` },
              }}
              onMouseEnter={() => {}}
              isAnimationActive={!window.matchMedia('(prefers-reduced-motion: reduce)').matches}
            />
          </AreaChart>
        </ResponsiveContainer>

        {currentPoint && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-2 rounded-lg bg-dark-950/80 backdrop-blur-sm border border-primary-500/20 shadow-lg"
            role="status"
            aria-live="polite"
          >
            <p className="text-xs font-medium text-primary-300">
              {formatDate(currentPoint.date)}: <span className="text-dark-50 font-bold">{parseFloat(String(currentPoint[dataKey])).toFixed(1)}{unit}</span>
            </p>
          </motion.div>
        )}
      </div>

      <div className="sr-only" aria-live="polite">
        {currentPoint
          ? t('analysis.chart.srPoint', {
              title,
              date: formatDate(currentPoint.date),
              value: parseFloat(String(currentPoint[dataKey])).toFixed(1),
              unit,
            })
          : t('analysis.chart.srLoaded', { title, count: filteredData.length })}
      </div>
    </motion.div>
  );
}
