import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  Download,
  Clock,
  Calendar,
  Loader2,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useI18n } from '../i18n';

const PERIODS = [
  { value: '1h', labelKey: 'reports.period.1h', icon: Clock, category: 'quick' },
  { value: '6h', labelKey: 'reports.period.6h', icon: Clock, category: 'quick' },
  { value: '12h', labelKey: 'reports.period.12h', icon: Clock, category: 'quick' },
  { value: '1d', labelKey: 'reports.period.1d', icon: Calendar, category: 'daily' },
  { value: '3d', labelKey: 'reports.period.3d', icon: Calendar, category: 'daily' },
  { value: '7d', labelKey: 'reports.period.7d', icon: Calendar, category: 'weekly' },
  { value: '14d', labelKey: 'reports.period.14d', icon: Calendar, category: 'weekly' },
  { value: '1m', labelKey: 'reports.period.1m', icon: Calendar, category: 'monthly' },
  { value: '3m', labelKey: 'reports.period.3m', icon: Calendar, category: 'monthly' },
  { value: '6m', labelKey: 'reports.period.6m', icon: Calendar, category: 'monthly' },
  { value: '1y', labelKey: 'reports.period.1y', icon: Calendar, category: 'yearly' },
  { value: 'all', labelKey: 'reports.period.all', icon: Calendar, category: 'yearly' },
];

const CATEGORIES = [
  { id: 'quick', labelKey: 'reports.category.quick' },
  { id: 'daily', labelKey: 'reports.category.daily' },
  { id: 'weekly', labelKey: 'reports.category.weekly' },
  { id: 'monthly', labelKey: 'reports.category.monthly' },
  { id: 'yearly', labelKey: 'reports.category.yearly' },
];

export default function Reports() {
  const { t } = useI18n();
  const [generating, setGenerating] = useState<string | null>(null);

  const handleDownload = async (period: string) => {
    setGenerating(period);
    try {
      await api.downloadReport(period);
      toast.success(t('reports.reportDownloaded'));
    } catch (err) {
      toast.error(t('reports.generateFailed'));
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="min-h-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-dark-50 flex items-center gap-3">
          <FileText className="w-6 h-6 text-primary-400" />
          {t('reports.title')}
        </h1>
        <p className="text-sm text-dark-400 mt-1">
          {t('reports.subtitle')}
        </p>
      </div>

      <div className="space-y-6">
        {CATEGORIES.map((cat, catIdx) => {
          const items = PERIODS.filter((p) => p.category === cat.id);
          if (items.length === 0) return null;
          return (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: catIdx * 0.1 }}
            >
              <h2 className="text-sm font-semibold text-dark-400 uppercase tracking-wider mb-3">
                {t(cat.labelKey)}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {items.map((period) => (
                  <button
                    key={period.value}
                    onClick={() => handleDownload(period.value)}
                    disabled={generating !== null}
                    className={clsx(
                      'premium-card text-left group gradient-border',
                      generating === period.value
                        ? 'border-primary-500/50 bg-primary-500/[0.05]'
                        : ''
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <period.icon className="w-5 h-5 text-dark-400 group-hover:text-primary-400 transition-colors" />
                      {generating === period.value ? (
                        <Loader2 className="w-4 h-4 text-primary-400 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4 text-dark-400 group-hover:text-primary-400 transition-colors opacity-0 group-hover:opacity-100" />
                      )}
                    </div>
                    <p className="text-sm font-medium text-dark-50">{t(period.labelKey)}</p>
                    <p className="text-xs text-dark-400 mt-1">{t('reports.pdfReport')}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
