import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Clock, Activity, TrendingUp, Award, Calendar, Play, Sparkles, ArrowUpRight, Zap, BarChart3 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { api } from '../services/api';
import OverallScoreCard from '../components/OverallScoreCard';
import PostureScoreCard from '../components/PostureScoreCard';
import EyeBlinkScoreCard from '../components/EyeBlinkScoreCard';
import DiseaseRiskCard from '../components/DiseaseRiskCard';
import AnalyticsChart from '../components/AnalyticsChart';
import ActivityTimeline from '../components/ActivityTimeline';
import AnimatedNumber from '../components/AnimatedNumber';
import HealthPulse from '../components/HealthPulse';
import toast from 'react-hot-toast';
import clsx from 'clsx';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    trends,
    sessions,
    dashboardSummary,
    latestScores,
    latestPosture,
    latestEyeBlink,
    latestDiseaseRisk,
    setTrends,
    setSessions,
    setDashboardSummary,
  } = useStore();

  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [summary, trendData, sessionData] = await Promise.all([
        api.fetchDashboardSummary(),
        api.fetchTrends(7),
        api.fetchSessions(),
      ]);
      setDashboardSummary(summary);
      setTrends(trendData?.trends || trendData || []);
      setSessions(sessionData?.sessions || sessionData || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <div className="space-y-2">
            <div className="skeleton h-8 w-64" />
            <div className="skeleton h-4 w-44" />
          </div>
          <div className="skeleton h-10 w-28 rounded-xl" />
        </div>
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-32 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <div className="skeleton h-[26rem] rounded-2xl" />
          <div className="space-y-4">
            <div className="skeleton h-40 rounded-2xl" />
            <div className="skeleton h-40 rounded-2xl" />
            <div className="skeleton h-40 rounded-2xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <div className="skeleton h-72 rounded-2xl" />
          <div className="skeleton h-72 rounded-2xl" />
        </div>
        <div className="skeleton h-6 w-48 mb-4" />
        <div className="skeleton h-72 rounded-2xl" />
      </div>
    );
  }

  if (!dashboardSummary) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-20 text-center"
      >
        <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-primary-500/10 to-violet-500/10 flex items-center justify-center mb-6 border border-primary-500/10 shadow-lg shadow-primary-500/5">
          <Activity className="w-12 h-12 text-primary-400/60" />
        </div>
        <h2 className="text-2xl font-bold text-dark-50 mb-3">No data yet</h2>
        <p className="text-sm text-dark-400 mb-8 max-w-md leading-relaxed">
          Start an analysis session to see your ergonomic health dashboard with scores, trends, and activity history.
        </p>
        <button
          onClick={() => navigate('/analysis')}
          className="btn-glow px-8 py-3 text-sm group"
        >
          <Play className="w-4 h-4" />
          Start Your First Analysis
          <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </button>
      </motion.div>
    );
  }

  const statsCards = [
    {
      label: 'Total Sessions',
      value: dashboardSummary?.total_sessions ?? 0,
      icon: Activity,
      gradient: 'from-blue-500 to-indigo-600',
      glow: 'shadow-blue-500/20',
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'Total Time',
      value: dashboardSummary?.total_hours
        ? dashboardSummary.total_hours.toFixed(1)
        : '0',
      suffix: 'h',
      icon: Clock,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'shadow-emerald-500/20',
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
    },
    {
      label: 'Average Score',
      value: dashboardSummary?.avg_score
        ? dashboardSummary.avg_score
        : 0,
      icon: TrendingUp,
      gradient: 'from-amber-500 to-orange-600',
      glow: 'shadow-amber-500/20',
      color: 'text-amber-400',
      bg: 'bg-amber-500/10',
      decimals: 1,
    },
    {
      label: 'Best Score',
      value: dashboardSummary?.best_score
        ? dashboardSummary.best_score
        : 0,
      icon: Award,
      gradient: 'from-pink-500 to-rose-600',
      glow: 'shadow-pink-500/20',
      color: 'text-pink-400',
      bg: 'bg-pink-500/10',
      decimals: 1,
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-dark-50 flex items-center gap-3">
            {getGreeting()}, User
            <div className="w-2 h-2 rounded-full bg-secondary-400 shadow-lg shadow-secondary-400/50 animate-pulse-soft" />
          </h1>
          <p className="text-sm text-dark-400 mt-1">
            Here's your ergonomic health overview
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={fetchData}
          className="btn-secondary text-sm px-4 py-2"
        >
          <RefreshCw className={clsx('w-4 h-4', loading && 'animate-spin')} />
          Refresh
        </motion.button>
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {statsCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.02 }}
            className="glass-card-premium group cursor-default"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs text-dark-400 font-medium">{stat.label}</span>
              <div className={clsx(
                'w-10 h-10 rounded-xl bg-gradient-to-br flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300',
                stat.gradient,
                stat.glow
              )}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="text-2xl font-bold text-dark-50">
              {stat.suffix ? (
                <span>
                  <AnimatedNumber value={Number(stat.value)} decimals={stat.decimals || 0} duration={1.5} />
                  <span className="text-lg text-dark-300">{stat.suffix}</span>
                </span>
              ) : (
                <AnimatedNumber value={Number(stat.value)} decimals={stat.decimals || 0} duration={1.5} />
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Score Overview */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {latestScores ? (
          <div className="relative">
            <OverallScoreCard scores={latestScores} />
          </div>
        ) : (
          <div className="glass-card-premium p-8 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-dark-800/50 flex items-center justify-center mb-4">
              <Activity className="w-8 h-8 text-dark-400" />
            </div>
            <p className="text-sm text-dark-400 font-medium">No recent session data</p>
            <p className="text-xs text-dark-400 mt-1">Start an analysis to see your scores</p>
          </div>
        )}
        {latestScores ? (
          <div className="space-y-4">
            <PostureScoreCard
              posture={latestPosture}
              score={latestScores?.posture ?? 0}
            />
            <EyeBlinkScoreCard
              blinkData={latestEyeBlink}
              score={latestScores?.eye_blink ?? 0}
            />
            <DiseaseRiskCard
              diseaseRisk={latestDiseaseRisk}
              score={latestScores?.disease_risk ?? 0}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="glass-card-premium p-6 flex flex-col items-center justify-center text-center">
                <Activity className="w-8 h-8 text-dark-400 mb-2" />
                <p className="text-xs text-dark-400">No data available</p>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Charts */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <AnalyticsChart
          data={trends}
          dataKey="avg_posture_score"
          color="#818cf8"
          title="Posture Score Trends"
        />
        <AnalyticsChart
          data={trends}
          dataKey="avg_eye_blink_score"
          color="#34d399"
          title="Blink Rate Trends"
        />
      </motion.div>

      {/* Recent Activity */}
      <motion.div variants={itemVariants}>
        <h2 className="text-lg font-semibold text-dark-50 mb-4 flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary-500/10 flex items-center justify-center">
            <Calendar className="w-4 h-4 text-primary-400" />
          </div>
          Recent Activity
        </h2>
        <ActivityTimeline sessions={sessions} />
      </motion.div>
    </motion.div>
  );
}
