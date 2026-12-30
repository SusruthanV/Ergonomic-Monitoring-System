import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, LogIn, Brain, RefreshCw, ArrowRight, Shield, Activity, Eye as EyeIcon, Sparkles, Heart, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';
import LanguageSwitcher from '../components/LanguageSwitcher';

function AuthVisualPanel() {
  const { t } = useI18n();
  return (
    <div className="hidden lg:flex flex-1 relative overflow-hidden bg-dark-950 items-center justify-center">
      <div className="absolute inset-0">
        <div className="absolute top-[10%] left-[15%] w-[350px] h-[350px] rounded-full bg-primary-500/[0.06] blur-[90px] animate-mesh-move" />
        <div className="absolute bottom-[15%] right-[10%] w-[300px] h-[300px] rounded-full bg-violet-500/[0.05] blur-[90px] animate-mesh-move" style={{ animationDelay: '-5s' }} />
        <div className="absolute top-[50%] left-[60%] w-[250px] h-[250px] rounded-full bg-secondary-500/[0.04] blur-[70px] animate-mesh-move" style={{ animationDelay: '-10s' }} />
        <div className="absolute top-[30%] right-[30%] w-[200px] h-[200px] rounded-full bg-pink-500/[0.03] blur-[60px] animate-mesh-move" style={{ animationDelay: '-7s' }} />
        <div className="bg-grid absolute inset-0 opacity-[0.06]" />
      </div>

      <div className="relative z-10 px-12 max-w-lg">
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10"
        >
          <div className="w-18 h-18 rounded-2xl bg-gradient-to-br from-primary-500 via-violet-500 to-primary-600 flex items-center justify-center shadow-2xl shadow-primary-500/30 mb-8 animate-glow-breathe">
            <Brain className="w-9 h-9 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-dark-50 mb-4 leading-tight">
            {t('auth.login.visualTitlePrefix')}{t('auth.login.visualTitlePrefix') && ' '}<span className="gradient-text-premium">{t('auth.login.visualTitleHighlight')}</span>{t('auth.login.visualTitleSuffix')}
          </h2>
          <p className="text-dark-400 leading-relaxed text-sm">
            {t('auth.login.visualDescription')}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="space-y-3"
        >
          {[
            { icon: Activity, labelKey: 'auth.login.feature.posture', color: 'text-blue-400', bg: 'bg-blue-500/10' },
            { icon: EyeIcon, labelKey: 'auth.login.feature.blink', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
            { icon: Shield, labelKey: 'auth.login.feature.risk', color: 'text-amber-400', bg: 'bg-amber-500/10' },
            { icon: Heart, labelKey: 'auth.login.feature.recommendations', color: 'text-pink-400', bg: 'bg-pink-500/10' },
          ].map((feature, i) => (
            <motion.div
              key={feature.labelKey}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.5 + i * 0.08 }}
              className="flex items-center gap-3 p-3 rounded-xl glass-card-premium"
            >
              <div className={`w-9 h-9 rounded-xl ${feature.bg} flex items-center justify-center`}>
                <feature.icon className={`w-4 h-4 ${feature.color}`} />
              </div>
              <span className="text-sm text-dark-200">{t(feature.labelKey)}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { setAuth, token } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (token) navigate('/');
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error(t('auth.login.fillAll'));
      return;
    }
    setLoading(true);
    setUnverifiedEmail(null);
    try {
      const res = await api.login(email, password);
      setAuth(res.user, res.access_token);
      toast.success(t('auth.login.welcomeBack', { name: res.user.name }));
      navigate('/');
    } catch (err: any) {
      if (err.message?.includes('not verified')) {
        setUnverifiedEmail(err.email || email);
        toast.error(t('auth.login.notVerifiedToast'));
      } else {
        toast.error(err.message || t('auth.login.loginFailed'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!unverifiedEmail) return;
    setResending(true);
    try {
      await api.resendOtp(unverifiedEmail);
      toast.success(t('auth.login.verificationResent'));
      navigate(`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`);
    } catch (err: any) {
      toast.error(err.message || t('auth.login.resendFailed'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex relative">
      <LanguageSwitcher className="absolute top-4 right-4 z-20" />
      <AuthVisualPanel />

      <div className="flex-1 flex items-center justify-center p-8 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none lg:hidden">
          <div className="absolute top-[5%] right-[10%] w-[350px] h-[350px] rounded-full bg-primary-500/[0.04] blur-[90px] animate-mesh-move" />
          <div className="absolute bottom-[10%] left-[5%] w-[300px] h-[300px] rounded-full bg-violet-500/[0.03] blur-[80px] animate-mesh-move" style={{ animationDelay: '-5s' }} />
          <div className="bg-grid absolute inset-0 opacity-[0.03]" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-500 via-violet-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30">
              <Brain className="w-5.5 h-5.5 text-white" />
            </div>
            <span className="text-xl font-bold">
              <span className="gradient-text-premium">Ergo</span>
              <span className="text-dark-50/70">Guard</span>
            </span>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-dark-50 mb-2">{t('auth.login.title')}</h1>
            <p className="text-sm text-dark-400">{t('auth.login.subtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-dark-300 mb-2">{t('auth.email')}</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setUnverifiedEmail(null); }}
                  placeholder={t('auth.emailPlaceholder')}
                  className="input-premium pl-11"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-dark-300 mb-2">{t('auth.password')}</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.login.passwordPlaceholder')}
                  className="input-premium pl-11 pr-11"
                />
                <button
                  type="button"
                  aria-label={showPassword ? t('auth.password.hide') : t('auth.password.show')}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-300 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-glow w-full mt-3 py-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  {t('auth.login.signIn')}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {unverifiedEmail && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-4 rounded-xl bg-accent-500/[0.08] border border-accent-500/20"
            >
              <p className="text-xs text-accent-400 text-center mb-3">
                {t('auth.login.notVerifiedNotice')}
              </p>
              <button
                onClick={handleResend}
                disabled={resending}
                className="w-full py-2 rounded-lg bg-accent-500/15 hover:bg-accent-500/25 text-accent-400 text-xs font-medium transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
                {resending ? t('auth.login.sending') : t('auth.login.resendCode')}
              </button>
            </motion.div>
          )}

          <p className="text-center text-sm text-dark-400 mt-8">
            {t('auth.login.noAccount')}{' '}
            <Link to="/register" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors inline-flex items-center gap-1 group">
              {t('auth.login.createOne')}
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
