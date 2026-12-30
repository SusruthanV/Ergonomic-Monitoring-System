import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  GitCompareArrows,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Calendar,
  Clock,
  BarChart3,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import { formatISTShort } from '../utils/dates';
import ComparisonBar from '../components/ComparisonBar';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { useI18n } from '../i18n';

interface SessionOption {
  id: number;
  created_at: string;
  duration_minutes: number;
  avg_overall_score: number | null;
}

export default function SessionComparison() {
  const { t } = useI18n();
  const [sessions, setSessions] = useState<SessionOption[]>([]);
  const [session1Id, setSession1Id] = useState<number | null>(null);
  const [session2Id, setSession2Id] = useState<number | null>(null);
  const [comparison, setComparison] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [comparing, setComparing] = useState(false);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const data = await api.fetchSessions();
      const allSessions = data?.sessions || [];
      const validSessions = allSessions.filter(
        (s: SessionOption) => s.avg_overall_score !== null
      );
      setSessions(validSessions);
      if (validSessions.length >= 2) {
        setSession1Id(validSessions[0].id);
        setSession2Id(validSessions[1].id);
      }
    } catch (err: any) {
      toast.error(err?.message || t('compare.error.loadSessions'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleCompare = async () => {
    if (!session1Id || !session2Id) {
      toast.error(t('compare.error.selectTwo'));
      return;
    }
    if (session1Id === session2Id) {
      toast.error(t('compare.error.selectDifferent'));
      return;
    }

    setComparing(true);
    setComparison(null);
    try {
      const data = await api.compareSessions(session1Id, session2Id);
      setComparison(data);
    } catch (err: any) {
      toast.error(err?.message || t('compare.error.compare'));
    } finally {
      setComparing(false);
    }
  };

  const getSessionLabel = (session: SessionOption) => {
    const date = formatISTShort(session.created_at);
    const score = session.avg_overall_score?.toFixed(1) || t('common.notAvailable');
    return t('compare.sessionOption', { date, score });
  };

  if (loading) {
    return (
      <div>
        <div className="skeleton h-8 w-64 mb-2" />
        <div className="skeleton h-4 w-48 mb-6" />
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="skeleton h-48 rounded-xl" />
          <div className="skeleton h-48 rounded-xl" />
        </div>
        <div className="skeleton h-72 rounded-2xl" />
      </div>
    );
  }

  if (sessions.length < 2) {
    return (
      <div
        className="flex flex-col items-center justify-center py-20 text-center"
      >
        <div className="w-20 h-20 rounded-2xl bg-dark-800/50 flex items-center justify-center mb-6">
          <GitCompareArrows className="w-10 h-10 text-dark-400" />
        </div>
        <h2 className="text-xl font-semibold text-dark-50 mb-2">{t('compare.notEnough.title')}</h2>
        <p className="text-sm text-dark-400 max-w-md">
          {t('compare.notEnough.description')}
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-full">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-dark-50 flex items-center gap-3">
          <GitCompareArrows className="w-6 h-6 text-primary-400" />
          {t('compare.title')}
        </h1>
        <p className="text-sm text-dark-400 mt-1">
          {t('compare.subtitle')}
        </p>
      </div>

      {/* Session Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-xl p-4"
        >
          <label className="text-xs text-dark-400 uppercase tracking-wider mb-2 block">
            {t('compare.session1.before')}
          </label>
          <select
            value={session1Id || ''}
            onChange={(e) => setSession1Id(Number(e.target.value))}
            className="w-full input-premium appearance-none cursor-pointer"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id} disabled={s.id === session2Id}>
                {getSessionLabel(s)}
              </option>
            ))}
          </select>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass rounded-xl p-4"
        >
          <label className="text-xs text-dark-400 uppercase tracking-wider mb-2 block font-medium">
            {t('compare.session2.after')}
          </label>
          <select
            value={session2Id || ''}
            onChange={(e) => setSession2Id(Number(e.target.value))}
            className="w-full input-premium appearance-none cursor-pointer"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id} disabled={s.id === session1Id}>
                {getSessionLabel(s)}
              </option>
            ))}
          </select>
        </motion.div>
      </div>

      {/* Compare Button */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex justify-center mb-6"
      >
        <button
          onClick={handleCompare}
          disabled={comparing || !session1Id || !session2Id || session1Id === session2Id}
          className={clsx(
            'px-6 py-3 rounded-xl font-semibold text-sm flex items-center gap-2 transition-all duration-300',
            comparing
              ? 'bg-primary-500/50 text-white cursor-not-allowed'
              : 'btn-primary shadow-lg shadow-primary-500/25 hover:shadow-primary-500/40'
          )}
        >
          {comparing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              {t('compare.comparing')}
            </>
          ) : (
            <>
              <GitCompareArrows className="w-4 h-4" />
              {t('compare.compareButton')}
            </>
          )}
        </button>
      </motion.div>

      {/* Results */}
      {comparison && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="premium-card text-center"
            >
              <div className="w-10 h-10 rounded-xl bg-secondary-500/10 flex items-center justify-center mx-auto mb-2">
                <TrendingUp className="w-5 h-5 text-secondary-400" />
              </div>
              <div className="text-2xl font-bold text-secondary-400">
                {comparison.summary.improved_count}
              </div>
              <div className="text-xs text-dark-400 font-medium">{t('compare.summary.improved')}</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 }}
              className="premium-card text-center"
            >
              <div className="w-10 h-10 rounded-xl bg-white/[0.03] flex items-center justify-center mx-auto mb-2 border border-white/[0.06]">
                <BarChart3 className="w-5 h-5 text-dark-400" />
              </div>
              <div className="text-2xl font-bold text-dark-400">
                {comparison.summary.unchanged_count}
              </div>
              <div className="text-xs text-dark-400 font-medium">{t('compare.summary.unchanged')}</div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="premium-card text-center"
            >
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center mx-auto mb-2">
                <TrendingDown className="w-5 h-5 text-red-400" />
              </div>
              <div className="text-2xl font-bold text-red-400">
                {comparison.summary.declined_count}
              </div>
              <div className="text-xs text-dark-400 font-medium">{t('compare.summary.declined')}</div>
            </motion.div>
          </div>

          {/* Session Info Side by Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 }}
              className="glass rounded-xl p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.06] flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-dark-400" />
                </div>
                <span className="text-sm font-semibold text-dark-200">{t('compare.session.label1')}</span>
              </div>
              <p className="text-xs text-dark-400 mb-2">{formatISTShort(comparison.session_1.created_at)}</p>
              <div className="flex items-center gap-2 text-xs text-dark-400">
                <Clock className="w-3.5 h-3.5" />
                <span>{t('compare.session.duration', { minutes: comparison.session_1.duration_minutes })}</span>
              </div>
              <div className="mt-3 pt-3 border-t border-dark-800">
                <div className="text-2xl font-bold text-dark-50">
                  {comparison.session_1.scores.overall.toFixed(1)}
                </div>
                <div className="text-xs text-dark-400">{t('compare.session.overallScore')}</div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="glass rounded-xl p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-primary-400" />
                </div>
                <span className="text-sm font-medium text-dark-200">{t('compare.session.label2')}</span>
              </div>
              <p className="text-xs text-dark-400 mb-2">{formatISTShort(comparison.session_2.created_at)}</p>
              <div className="flex items-center gap-2 text-xs text-dark-400">
                <Clock className="w-3.5 h-3.5" />
                <span>{t('compare.session.duration', { minutes: comparison.session_2.duration_minutes })}</span>
              </div>
              <div className="mt-3 pt-3 border-t border-dark-800">
                <div className="text-2xl font-bold text-dark-50">
                  {comparison.session_2.scores.overall.toFixed(1)}
                </div>
                <div className="text-xs text-dark-400">{t('compare.session.overallScore')}</div>
              </div>
            </motion.div>
          </div>

          {/* Comparison Bars */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <h2 className="text-lg font-semibold text-dark-50 mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary-400" />
              {t('compare.details.title')}
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <ComparisonBar
                label={t('compare.metric.overallScore')}
                before={comparison.comparison.overall_score.before}
                after={comparison.comparison.overall_score.after}
                change={comparison.comparison.overall_score.change}
                percentChange={comparison.comparison.overall_score.percent_change}
                improved={comparison.comparison.overall_score.improved}
                higherIsBetter={true}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
            >
              <ComparisonBar
                label={t('compare.metric.postureScore')}
                before={comparison.comparison.posture_score.before}
                after={comparison.comparison.posture_score.after}
                change={comparison.comparison.posture_score.change}
                percentChange={comparison.comparison.posture_score.percent_change}
                improved={comparison.comparison.posture_score.improved}
                higherIsBetter={true}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <ComparisonBar
                label={t('compare.metric.eyeBlinkScore')}
                before={comparison.comparison.eye_blink_score.before}
                after={comparison.comparison.eye_blink_score.after}
                change={comparison.comparison.eye_blink_score.change}
                percentChange={comparison.comparison.eye_blink_score.percent_change}
                improved={comparison.comparison.eye_blink_score.improved}
                higherIsBetter={true}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 }}
            >
              <ComparisonBar
                label={t('compare.metric.diseaseRiskScore')}
                before={comparison.comparison.disease_risk_score.before}
                after={comparison.comparison.disease_risk_score.after}
                change={comparison.comparison.disease_risk_score.change}
                percentChange={comparison.comparison.disease_risk_score.percent_change}
                improved={comparison.comparison.disease_risk_score.improved}
                higherIsBetter={true}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <ComparisonBar
                label={t('compare.metric.neckAngle')}
                before={comparison.comparison.neck_angle.before}
                after={comparison.comparison.neck_angle.after}
                change={comparison.comparison.neck_angle.change}
                percentChange={comparison.comparison.neck_angle.percent_change}
                improved={comparison.comparison.neck_angle.improved}
                higherIsBetter={false}
                unit="°"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65 }}
            >
              <ComparisonBar
                label={t('compare.metric.shoulderAngle')}
                before={comparison.comparison.shoulder_angle.before}
                after={comparison.comparison.shoulder_angle.after}
                change={comparison.comparison.shoulder_angle.change}
                percentChange={comparison.comparison.shoulder_angle.percent_change}
                improved={comparison.comparison.shoulder_angle.improved}
                higherIsBetter={false}
                unit="°"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
            >
              <ComparisonBar
                label={t('compare.metric.spineAngle')}
                before={comparison.comparison.spine_angle.before}
                after={comparison.comparison.spine_angle.after}
                change={comparison.comparison.spine_angle.change}
                percentChange={comparison.comparison.spine_angle.percent_change}
                improved={comparison.comparison.spine_angle.improved}
                higherIsBetter={false}
                unit="°"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.75 }}
            >
              <ComparisonBar
                label={t('compare.metric.blinkRate')}
                before={comparison.comparison.blink_rate.before}
                after={comparison.comparison.blink_rate.after}
                change={comparison.comparison.blink_rate.change}
                percentChange={comparison.comparison.blink_rate.percent_change}
                improved={comparison.comparison.blink_rate.improved}
                higherIsBetter={false}
                unit={`/${t('common.minutes')}`}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
            >
              <ComparisonBar
                label={t('compare.metric.overallRiskScore')}
                before={comparison.comparison.risk_score.before}
                after={comparison.comparison.risk_score.after}
                change={comparison.comparison.risk_score.change}
                percentChange={comparison.comparison.risk_score.percent_change}
                improved={comparison.comparison.risk_score.improved}
                higherIsBetter={false}
                unit="%"
              />
            </motion.div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
