import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings as SettingsIcon,
  Camera,
  Sliders,
  Bell,
  Database,
  Sun,
  Moon,
  Trash2,
  Save,
  X,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';
import LanguageSwitcher from '../components/LanguageSwitcher';

export default function Settings() {
  const { t } = useI18n();
  const lastThemeClick = useRef<number>(0);
  const firstClickTheme = useRef<'dark' | 'light' | null>(null);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const soundEnabled = useStore((s) => s.soundEnabled);
  const setSoundEnabled = useStore((s) => s.setSoundEnabled);
  const volume = useStore((s) => s.volume);
  const setVolume = useStore((s) => s.setVolume);
  const [cameraDevice, setCameraDevice] = useState('default');
  const [analysisInterval, setAnalysisInterval] = useState(2000);
  const [neckThreshold, setNeckThreshold] = useState(15);
  const [shoulderThreshold, setShoulderThreshold] = useState(20);
  const [spineThreshold, setSpineThreshold] = useState(15);
  const [notifications, setNotifications] = useState(true);
  const [dataRetention, setDataRetention] = useState(90);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    firstClickTheme.current = null;
  }, [theme]);

  const markUnsaved = () => setSaved(false);

  const handleSave = () => {
    toast.success(t('settings.savedToast'));
    setSaved(true);
  };

  const handleReset = () => {
    console.log('[Settings] handleReset called');
    setCameraDevice('default');
    setAnalysisInterval(2000);
    setNeckThreshold(15);
    setShoulderThreshold(20);
    setSpineThreshold(15);
    setNotifications(true);
    setDataRetention(90);
    setTheme('dark');
    setSoundEnabled(true);
    setVolume(0.5);
    setConfirmReset(false);
    toast.success(t('settings.resetToast'));
    setSaved(true);
  };

  const sections = [
    {
      id: 'camera',
      icon: Camera,
      title: t('settings.camera.title'),
      description: t('settings.camera.description'),
      content: (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-dark-400 mb-1.5 block font-medium">{t('settings.camera.device')}</label>
            <select
              value={cameraDevice}
              onChange={(e) => { setCameraDevice(e.target.value); markUnsaved(); }}
              className="input-premium appearance-none cursor-pointer"
            >
              <option value="default">{t('settings.camera.default')}</option>
              <option value="external">{t('settings.camera.external')}</option>
            </select>
          </div>
        </div>
      ),
    },
    {
      id: 'analysis',
      icon: Sliders,
      title: t('settings.analysis.title'),
      description: t('settings.analysis.description'),
      content: (
        <div className="space-y-4">
          <div>
            <label className="text-xs text-dark-400 mb-1.5 block font-medium">
              {t('settings.analysis.interval', { seconds: (analysisInterval / 1000).toFixed(1) })}
            </label>
            <input
              type="range"
              min={500}
              max={5000}
              step={100}
              value={analysisInterval}
              onChange={(e) => { setAnalysisInterval(Number(e.target.value)); markUnsaved(); }}
              className="w-full accent-primary-500"
            />
            <div className="flex justify-between text-[10px] text-dark-400 mt-1">
              <span>0.5s</span>
              <span>5.0s</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'posture',
      icon: RefreshCw,
      title: t('settings.posture.title'),
      description: t('settings.posture.description'),
      content: (
        <div className="space-y-4">
          {[
            { labelKey: 'settings.posture.neck', value: neckThreshold, set: setNeckThreshold, max: 45 },
            { labelKey: 'settings.posture.shoulder', value: shoulderThreshold, set: setShoulderThreshold, max: 45 },
            { labelKey: 'settings.posture.spine', value: spineThreshold, set: setSpineThreshold, max: 45 },
          ].map((threshold) => (
            <div key={threshold.labelKey}>
              <label className="text-xs text-dark-400 mb-1.5 block font-medium">{t(threshold.labelKey)}: {threshold.value}°</label>
              <input
                type="range"
                min={5}
                max={threshold.max}
                step={1}
                value={threshold.value}
                onChange={(e) => { threshold.set(Number(e.target.value)); markUnsaved(); }}
                className="w-full accent-primary-500"
              />
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'notifications',
      icon: Bell,
      title: t('settings.notifications.title'),
      description: t('settings.notifications.description'),
      content: (
        <div className="space-y-3">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] cursor-pointer hover:bg-white/[0.04] transition-all">
            <div>
              <span className="text-sm text-dark-50 font-medium">{t('settings.notifications.pushTitle')}</span>
              <p className="text-xs text-dark-400 mt-0.5">{t('settings.notifications.pushDescription')}</p>
            </div>
            <button
              aria-label={t('settings.notifications.pushTitle')}
              onClick={() => { setNotifications(!notifications); markUnsaved(); }}
              className={clsx(
                'w-11 h-6 rounded-full transition-all duration-300 relative',
                notifications ? 'bg-gradient-to-r from-primary-500 to-violet-500' : 'bg-dark-600'
              )}
            >
              <div
                className={clsx(
                  'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300',
                  notifications ? 'left-[22px]' : 'left-0.5'
                )}
              />
            </button>
          </label>
        </div>
      ),
    },
    {
      id: 'sound',
      icon: Volume2,
      title: t('settings.sound.title'),
      description: t('settings.sound.description'),
      content: (
        <div className="space-y-4">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] cursor-pointer hover:bg-white/[0.04] transition-all">
            <div>
              <span className="text-sm text-dark-50 font-medium">{t('settings.sound.alertsTitle')}</span>
              <p className="text-xs text-dark-400 mt-0.5">{t('settings.sound.alertsDescription')}</p>
            </div>
            <button
              aria-label={t('settings.sound.alertsTitle')}
              onClick={() => { setSoundEnabled(!soundEnabled); markUnsaved(); }}
              className={clsx(
                'w-11 h-6 rounded-full transition-all duration-300 relative',
                soundEnabled ? 'bg-gradient-to-r from-primary-500 to-violet-500' : 'bg-dark-600'
              )}
            >
              <div
                className={clsx(
                  'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300',
                  soundEnabled ? 'left-[22px]' : 'left-0.5'
                )}
              />
            </button>
          </label>
          {soundEnabled && (
            <>
              <div>
                <label className="text-xs text-dark-400 mb-1.5 block font-medium">{t('settings.sound.volume', { percent: Math.round(volume * 100) })}</label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => { setVolume(Number(e.target.value)); markUnsaved(); }}
                  className="w-full accent-primary-500"
                />
                <div className="flex justify-between text-[10px] text-dark-400 mt-1">
                  <span>{t('settings.sound.mute')}</span>
                  <span>{t('settings.sound.max')}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  try {
                    const ctx = new AudioContext();
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.frequency.value = 440;
                    osc.type = 'sine';
                    gain.gain.setValueAtTime(volume * 0.8, ctx.currentTime);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.3);
                  } catch (e) { /* ignore */ }
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-medium hover:bg-primary-500/20 transition-all flex items-center justify-center gap-2"
              >
                <VolumeX className="w-4 h-4" />
                {t('settings.sound.test')}
              </button>
            </>
          )}
        </div>
      ),
    },
    {
      id: 'data',
      icon: Database,
      title: t('settings.data.title'),
      description: t('settings.data.description'),
      content: (
        <div className="space-y-4">
          <div>
            <label className="text-xs text-dark-400 mb-1.5 block font-medium">{t('settings.data.retention', { days: dataRetention })}</label>
            <input
              type="range"
              min={7}
              max={365}
              step={1}
              value={dataRetention}
              onChange={(e) => { setDataRetention(Number(e.target.value)); markUnsaved(); }}
              className="w-full accent-primary-500"
            />
            <div className="flex justify-between text-[10px] text-dark-400 mt-1">
              <span>{t('settings.data.days7')}</span>
              <span>{t('settings.data.days365')}</span>
            </div>
          </div>
          <button
            onClick={() => setConfirmReset(true)}
            className="w-full px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-all flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            {t('settings.data.resetAll')}
          </button>
        </div>
      ),
    },
    {
      id: 'theme',
      icon: theme === 'dark' ? Moon : Sun,
      title: t('settings.appearance.title'),
      description: t('settings.appearance.description'),
      content: (
        <div className="flex gap-3">
          {[
            { mode: 'dark' as const, labelKey: 'settings.appearance.dark', icon: Moon },
            { mode: 'light' as const, labelKey: 'settings.appearance.light', icon: Sun },
          ].map((option, index) => (
            <button
              key={option.mode}
              onClick={(e) => { e.stopPropagation(); e.preventDefault(); if (e.nativeEvent && e.nativeEvent.detail === 0) return; const now = Date.now(); if (now - lastThemeClick.current < 300) return; if (firstClickTheme.current && firstClickTheme.current !== option.mode) return; firstClickTheme.current = option.mode; lastThemeClick.current = now; setTheme(option.mode); markUnsaved(); }}
              className={clsx(
                'flex-1 p-4 rounded-xl flex flex-col items-center gap-2 transition-all duration-300 relative z-10',
                theme === option.mode
                  ? 'bg-primary-500/10 border border-primary-500/30 text-primary-400 shadow-lg shadow-primary-500/10'
                  : 'bg-white/[0.02] border border-white/[0.04] text-dark-400 hover:text-dark-50 hover:bg-white/[0.04]'
              )}
            >
              <option.icon className="w-6 h-6" />
              <span className="text-sm font-medium">{t(option.labelKey)}</span>
            </button>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-full max-w-4xl mx-auto">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-dark-50 flex items-center gap-3">
            <SettingsIcon className="w-6 h-6 text-primary-400" />
            {t('settings.title')}
          </h1>
          <p className="text-sm text-dark-400 mt-1">{t('settings.subtitle')}</p>
        </div>
        <LanguageSwitcher className="mt-1" />
      </div>

      <div className="space-y-4 mb-8">
        {sections.map((section, i) => (
          <motion.div
            key={section.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center">
                <section.icon className="w-5 h-5 text-primary-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-dark-50">{section.title}</h3>
                <p className="text-xs text-dark-400">{section.description}</p>
              </div>
            </div>
            {section.content}
          </motion.div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-3 pb-8">
        <button
          onClick={() => { setSaved(true); toast(t('settings.discardedToast')); }}
          disabled={saved}
          className={clsx(
            'btn-secondary px-6 py-2.5',
            saved && 'opacity-40 cursor-not-allowed transform-none'
          )}
        >
          <X className="w-4 h-4" />
          {t('common.cancel')}
        </button>
        <button
          onClick={handleSave}
          disabled={saved}
          className={clsx(
            saved
              ? 'bg-primary-500/30 text-primary-300 cursor-not-allowed px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2'
              : 'btn-primary px-6 py-2.5'
          )}
        >
          <Save className="w-4 h-4" />
          {t('settings.saveChanges')}
        </button>
      </div>

      <AnimatePresence>
        {confirmReset && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass rounded-2xl p-6 max-w-sm mx-4"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                  <Trash2 className="w-5 h-5 text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-dark-50">{t('settings.resetConfirmTitle')}</h3>
              </div>
              <p className="text-sm text-dark-300 mb-6">
                {t('settings.resetConfirmDescription')}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 btn-secondary py-2.5"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleReset}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-red-500/25"
                >
                  <Trash2 className="w-4 h-4" />
                  {t('settings.resetConfirmButton')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
