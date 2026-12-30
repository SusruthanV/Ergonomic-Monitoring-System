import { motion, useScroll, useTransform } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Stethoscope,
  Eye,
  Shield,
  Award,
  ArrowRight,
  TrendingUp,
  Zap,
  Users,
  Sparkles,
  ChevronRight,
  Brain,
  Heart,
  Play,
  Star,
  Check,
  Globe,
  Lock,
  BarChart3,
  Smartphone,
  Bot,
} from 'lucide-react';
import PremiumParticles from '../components/PremiumParticles';
import AnimatedNumber from '../components/AnimatedNumber';
import { useI18n } from '../i18n';

const features: {
  icon: LucideIcon;
  titleKey: string;
  descriptionKey: string;
  gradient: string;
  glow: string;
  color: string;
  bg: string;
  to?: string;
}[] = [
  {
    icon: Activity,
    titleKey: 'home.feature.posture.title',
    descriptionKey: 'home.feature.posture.description',
    gradient: 'from-blue-500 to-indigo-600',
    glow: 'shadow-blue-500/25',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    icon: Eye,
    titleKey: 'home.feature.blink.title',
    descriptionKey: 'home.feature.blink.description',
    gradient: 'from-emerald-500 to-teal-600',
    glow: 'shadow-emerald-500/25',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: Shield,
    titleKey: 'home.feature.disease.title',
    descriptionKey: 'home.feature.disease.description',
    gradient: 'from-amber-500 to-orange-600',
    glow: 'shadow-amber-500/25',
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
  },
  {
    icon: Award,
    titleKey: 'home.feature.scoring.title',
    descriptionKey: 'home.feature.scoring.description',
    gradient: 'from-pink-500 to-rose-600',
    glow: 'shadow-pink-500/25',
    color: 'text-pink-400',
    bg: 'bg-pink-500/10',
  },
  {
    icon: Stethoscope,
    titleKey: 'home.feature.care.title',
    descriptionKey: 'home.feature.care.description',
    gradient: 'from-teal-500 to-emerald-600',
    glow: 'shadow-teal-500/25',
    color: 'text-teal-400',
    bg: 'bg-teal-500/10',
    to: '/consultation',
  },
  {
    icon: Bot,
    titleKey: 'home.feature.assistant.title',
    descriptionKey: 'home.feature.assistant.description',
    gradient: 'from-fuchsia-500 to-purple-600',
    glow: 'shadow-fuchsia-500/25',
    color: 'text-fuchsia-400',
    bg: 'bg-fuchsia-500/10',
    to: '/assistant',
  },
];

const stats = [
  { labelKey: 'home.stats.sessions', value: 1247, icon: Zap, color: 'text-blue-400', bg: 'bg-blue-500/10', suffix: '+' },
  { labelKey: 'home.stats.avgPosture', value: 94.2, icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10', suffix: '%', decimals: 1 },
  { labelKey: 'home.stats.diseases', value: 12, icon: Shield, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  { labelKey: 'home.stats.users', value: 8500, icon: Users, color: 'text-pink-400', bg: 'bg-pink-500/10', suffix: '+' },
];

const capabilities = [
  { icon: Brain, labelKey: 'home.capability.ai.title', descriptionKey: 'home.capability.ai.description' },
  { icon: Globe, labelKey: 'home.capability.realtime.title', descriptionKey: 'home.capability.realtime.description' },
  { icon: Lock, labelKey: 'home.capability.privacy.title', descriptionKey: 'home.capability.privacy.description' },
  { icon: BarChart3, labelKey: 'home.capability.analytics.title', descriptionKey: 'home.capability.analytics.description' },
  { icon: Smartphone, labelKey: 'home.capability.everywhere.title', descriptionKey: 'home.capability.everywhere.description' },
  { icon: Heart, labelKey: 'home.capability.health.title', descriptionKey: 'home.capability.health.description' },
];

const testimonials = [
  { name: 'Dr. Sarah Chen', roleKey: 'home.testimonial.chen.role', textKey: 'home.testimonial.chen.text' },
  { name: 'Marcus Webb', roleKey: 'home.testimonial.webb.role', textKey: 'home.testimonial.webb.text' },
  { name: 'Lisa Park', roleKey: 'home.testimonial.park.role', textKey: 'home.testimonial.park.text' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

export default function Home() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 150]);
  const heroOpacity = useTransform(scrollY, [0, 400], [1, 0]);

  return (
    <div className="min-h-full">
      {/* Hero Section */}
      <div className="relative overflow-x-hidden">
        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="relative pt-16 pb-20 text-center"
        >
          {/* Background mesh gradient */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-primary-500/[0.06] blur-[120px] animate-mesh-move" />
            <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-violet-500/[0.05] blur-[100px] animate-mesh-move" style={{ animationDelay: '-5s' }} />
            <div className="absolute top-1/2 left-1/2 w-[300px] h-[300px] rounded-full bg-secondary-500/[0.04] blur-[80px] animate-mesh-move" style={{ animationDelay: '-10s' }} />
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Premium badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full glass-card-premium mb-8"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-violet-500 flex items-center justify-center shadow-lg shadow-primary-500/30">
                <Sparkles className="w-3 h-3 text-white" />
              </div>
              <span className="text-xs font-semibold tracking-wider text-primary-300">{t('home.hero.badge')}</span>
              <div className="w-1.5 h-1.5 rounded-full bg-secondary-400 animate-pulse-soft" />
            </motion.div>

            {/* Main heading */}
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="text-7xl md:text-[120px] font-extrabold mb-6 tracking-tight leading-[1.1] py-1 pb-3"
            >
              <span className="gradient-text-premium block pb-2">ErgoGuard</span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="text-xl md:text-2xl text-dark-200 max-w-3xl mx-auto mb-3 font-semibold"
            >
              {t('home.hero.subtitle')}
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45 }}
              className="text-base text-dark-400 max-w-2xl mx-auto mb-10 leading-relaxed"
            >
              {t('home.hero.description')}
            </motion.p>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.55 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <button
                onClick={() => navigate('/analysis')}
                className="btn-glow px-10 py-4 text-base group"
              >
                <Zap className="w-5 h-5" />
                {t('home.hero.startAnalysis')}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="btn-secondary px-10 py-4 text-base group"
              >
                <Play className="w-4 h-4" />
                {t('home.hero.viewDashboard')}
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </motion.div>

            {/* Trust indicators */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.7 }}
              className="flex items-center justify-center gap-6 mt-8 text-xs text-dark-400"
            >
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-secondary-400" />
                <span>{t('home.hero.free')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-secondary-400" />
                <span>{t('home.hero.noInstall')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-secondary-400" />
                <span>{t('home.hero.privacyFirst')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-secondary-400" />
                <span>{t('home.hero.instant')}</span>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Stats Section */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16"
      >
        {stats.map((stat) => (
          <motion.div
            key={stat.labelKey}
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.02 }}
            className="glass-card-premium text-center group cursor-default"
          >
            <div className={`w-12 h-12 rounded-2xl ${stat.bg} flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
            </div>
            <div className="text-3xl font-bold text-dark-50 mb-1">
              <AnimatedNumber
                value={stat.value}
                decimals={stat.decimals || 0}
                suffix={stat.suffix || ''}
                duration={2}
              />
            </div>
            <div className="text-xs text-dark-400 font-medium">{t(stat.labelKey)}</div>
          </motion.div>
        ))}
      </motion.div>

      {/* Features Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-50px" }}
        className="mb-20"
      >
        <motion.div variants={itemVariants} className="text-center mb-12">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card mb-4 text-xs font-semibold text-primary-300 tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            {t('home.features.badge')}
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-dark-50 mb-4">
            {t('home.features.titlePrefix')}{t('home.features.titlePrefix') && ' '}<span className="gradient-text-premium">{t('home.features.titleHighlight')}</span>{t('home.features.titleSuffix')}
          </h2>
          <p className="text-dark-400 max-w-2xl mx-auto">
            {t('home.features.description')}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature, i) => (
            <motion.div
              key={feature.titleKey}
              variants={itemVariants}
              whileHover={{ y: -8, scale: 1.02 }}
              onClick={() => feature.to && navigate(feature.to)}
              className="glass-card-premium group cursor-pointer gradient-border"
            >
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-6 shadow-lg ${feature.glow} group-hover:shadow-xl group-hover:scale-110 transition-all duration-400`}>
                <feature.icon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-lg font-bold text-dark-50 mb-3">{t(feature.titleKey)}</h3>
              <p className="text-sm text-dark-400 leading-relaxed mb-5">{t(feature.descriptionKey)}</p>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-primary-400 opacity-0 group-hover:opacity-100 transition-all duration-300">
                {t('common.learnMore')} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Capabilities Section */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-50px" }}
        className="mb-20"
      >
        <motion.div variants={itemVariants} className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-dark-50 mb-4">
            {t('home.capabilities.titlePrefix')}{t('home.capabilities.titlePrefix') && ' '}<span className="gradient-text-premium">{t('home.capabilities.titleHighlight')}</span>{t('home.capabilities.titleSuffix')}
          </h2>
          <p className="text-dark-400 max-w-2xl mx-auto">
            {t('home.capabilities.description')}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {capabilities.map((cap, i) => (
            <motion.div
              key={cap.labelKey}
              variants={itemVariants}
              whileHover={{ y: -4 }}
              className="glass-card-premium flex items-start gap-4 group"
            >
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500/15 to-violet-500/10 flex items-center justify-center flex-shrink-0 border border-primary-500/10 group-hover:border-primary-500/20 transition-colors shadow-lg shadow-primary-500/5">
                <cap.icon className="w-5 h-5 text-primary-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-dark-50 mb-1">{t(cap.labelKey)}</h3>
                <p className="text-xs text-dark-400 leading-relaxed">{t(cap.descriptionKey)}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Testimonials */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-50px" }}
        className="mb-20"
      >
        <motion.div variants={itemVariants} className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-dark-50 mb-4">
            {t('home.testimonials.titlePrefix')}{t('home.testimonials.titlePrefix') && ' '}<span className="gradient-text-premium">{t('home.testimonials.titleHighlight')}</span>{t('home.testimonials.titleSuffix')}
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {testimonials.map((testimonial, i) => (
            <motion.div
              key={testimonial.name}
              variants={itemVariants}
              whileHover={{ y: -4 }}
              className="glass-card-premium group"
            >
              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} className="w-4 h-4 text-amber-400 fill-amber-400" />
                ))}
              </div>
              <p className="text-sm text-dark-300 leading-relaxed mb-6">"{t(testimonial.textKey)}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500/20 to-violet-500/20 flex items-center justify-center border border-primary-500/10">
                  <span className="text-sm font-bold text-primary-400">{testimonial.name[0]}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-dark-50">{testimonial.name}</p>
                  <p className="text-[11px] text-dark-400">{t(testimonial.roleKey)}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* CTA Section */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="mb-16"
      >
        <div className="glass-card-premium text-center p-12 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary-500/[0.04] via-violet-500/[0.03] to-secondary-500/[0.04] pointer-events-none" />
          <div className="absolute inset-0 bg-grid-dense opacity-[0.025] pointer-events-none" />

          <div className="relative z-10">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary-500 via-violet-500 to-primary-600 flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-primary-500/30 animate-glow-breathe">
              <Brain className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-dark-50 mb-4">
              {t('home.cta.titlePrefix')}{t('home.cta.titlePrefix') && ' '}<span className="gradient-text-premium">{t('home.cta.titleHighlight')}</span>{t('home.cta.titleSuffix')}
            </h2>
            <p className="text-dark-400 max-w-xl mx-auto mb-8">
              {t('home.cta.description')}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => navigate('/analysis')}
                className="btn-glow px-10 py-4 text-base group"
              >
                <Zap className="w-5 h-5" />
                {t('home.cta.getStarted')}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="btn-secondary px-10 py-4 text-base"
              >
                <BarChart3 className="w-4 h-4" />
                {t('home.cta.exploreDashboard')}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
