import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, CheckCircle, RefreshCw, Brain, ArrowRight, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import LanguageSwitcher from '../components/LanguageSwitcher';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const otpParam = searchParams.get('otp') || '';
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [fallbackOtp, setFallbackOtp] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!email) {
      navigate('/register');
    }
  }, [email, navigate]);

  useEffect(() => {
    if (otpParam && otpParam.length === 6) {
      setOtp(otpParam.split(''));
    }
  }, [otpParam]);

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(0, 1);
    setOtp(newOtp);
    if (value && index < 5) {
      const next = document.getElementById(`otp-${index + 1}`);
      next?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prev = document.getElementById(`otp-${index - 1}`);
      prev?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length !== 6) {
      toast.error(t('auth.verify.enterFullCode'));
      return;
    }
    setLoading(true);
    try {
      await api.verifyOtp(email, code);
      toast.success(t('auth.verify.success'));
      navigate('/login');
    } catch (err: any) {
      toast.error(err.message || t('auth.verify.failed'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setFallbackOtp(null);
    try {
      const res = await api.resendOtp(email);
      if (res.otp) {
        setFallbackOtp(res.otp);
        toast(t('auth.emailFailedToast'), { icon: '📋', duration: 10000 });
      } else {
        toast.success(t('auth.verify.newOtpSent'));
      }
    } catch (err: any) {
      toast.error(err.message || t('auth.verify.resendFailed'));
    } finally {
      setResending(false);
    }
  };

  const copyOtp = () => {
    if (fallbackOtp) {
      navigator.clipboard.writeText(fallbackOtp);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <LanguageSwitcher className="absolute top-4 right-4 z-20" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[10%] left-[20%] w-[300px] h-[300px] rounded-full bg-secondary-500/[0.05] blur-[80px] animate-aurora" />
        <div className="absolute bottom-[10%] right-[15%] w-[250px] h-[250px] rounded-full bg-primary-500/[0.04] blur-[80px] animate-aurora" style={{ animationDelay: '-4s' }} />
        <div className="bg-grid absolute inset-0 opacity-[0.03]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md px-4"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-secondary-400 to-teal-500 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-secondary-500/25">
            <Mail className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-dark-50 mb-2">{t('auth.verify.title')}</h1>
          <p className="text-sm text-dark-400">
            {t('auth.verify.sentTo')}{' '}
            <span className="text-primary-400 font-semibold">{email}</span>
          </p>
        </div>

        <div className="glass-card">
          <div className="flex items-center justify-center gap-3 mb-8">
            {otp.map((digit, i) => (
              <input
                key={i}
                id={`otp-${i}`}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="w-12 h-14 text-center text-xl font-bold input-premium"
              />
            ))}
          </div>

          <button
            onClick={handleVerify}
            disabled={loading || otp.join('').length !== 6}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                {t('auth.verify.verifyButton')}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="text-center mt-6">
            <button
              onClick={handleResend}
              disabled={resending}
              className="inline-flex items-center gap-1.5 text-sm text-dark-400 hover:text-primary-400 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              {resending ? t('auth.verify.sending') : t('auth.verify.resendCode')}
            </button>
          </div>

          <p className="text-center text-xs text-dark-400 mt-4">
            {t('auth.verify.expiryNote')}
          </p>
        </div>

        {fallbackOtp && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-4 rounded-xl bg-amber-500/[0.08] border border-amber-500/20 text-center"
          >
            <p className="text-xs text-amber-400 mb-2 font-medium">{t('auth.verify.emailFailedLabel')}</p>
            <div className="flex items-center justify-center gap-3">
              <span className="text-xl font-bold text-amber-300 font-mono tracking-[6px]">{fallbackOtp}</span>
              <button onClick={copyOtp} aria-label={t('common.copy')} className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 transition-colors">
                {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
              </button>
            </div>
            <p className="text-[10px] text-amber-500/60 mt-1.5">{t('auth.backendLogs')}</p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
