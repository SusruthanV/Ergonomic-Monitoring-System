import { Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, Timer, Award, Zap, TrendingUp } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import CommandPalette from './CommandPalette';
import HealthPulse from './HealthPulse';
import LanguageSwitcher from './LanguageSwitcher';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';
import clsx from 'clsx';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function BackgroundEffects() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute -top-[20%] -right-[10%] w-[500px] h-[500px] rounded-full bg-primary-500/[0.03] blur-[100px] animate-aurora" />
      <div className="absolute -bottom-[20%] -left-[10%] w-[400px] h-[400px] rounded-full bg-violet-500/[0.03] blur-[100px] animate-aurora" style={{ animationDelay: '-4s' }} />
      <div className="absolute top-[40%] left-[30%] w-[300px] h-[300px] rounded-full bg-secondary-500/[0.02] blur-[80px] animate-aurora" style={{ animationDelay: '-8s' }} />
    </div>
  );
}

function TopBar() {
  const { isSessionActive, sessionElapsed, latestScores } = useStore();
  const { t } = useI18n();

  return (
    <div className="h-12 glass flex items-center justify-between px-5 flex-shrink-0 relative z-20">

      <div className="flex items-center gap-4 relative">
        <CommandPalette />
      </div>

      <div className="flex items-center gap-4 relative">
        {isSessionActive && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-3"
          >
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary-500/[0.08] border border-primary-500/15">
              <div className="relative">
                <div className="w-2 h-2 rounded-full bg-primary-400 shadow-lg shadow-primary-400/50 animate-pulse-soft" />
              </div>
              <Timer className="w-3.5 h-3.5 text-primary-400" />
              <span className="text-xs font-mono font-bold text-primary-300">{formatTime(sessionElapsed)}</span>
            </div>

            {latestScores && (
              <HealthPulse score={latestScores.overall} size="sm" showLabel={false} />
            )}
          </motion.div>
        )}

        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-dark-800/50 border border-dark-700/30">
            <div className="relative">
              <Wifi className="w-3 h-3 text-secondary-500" />
              <div className="absolute -top-0.5 -right-0.5 w-1 h-1 rounded-full bg-secondary-500 animate-pulse-soft" />
            </div>
            <span className="text-[10px] text-secondary-400 font-medium">{t('topbar.live')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const location = useLocation();
  const { isSessionActive, isFullscreen } = useStore();
  const { t } = useI18n();

  return (
    <div className="flex h-screen bg-dark-950 overflow-hidden">
      <div className="noise-overlay" />

      {!isFullscreen && (
        <aside className="w-64 flex-shrink-0 glass z-30 relative overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -bottom-[40%] -right-[60%] w-[200px] h-[200px] rounded-full bg-primary-500/[0.02] blur-[60px]" />
          </div>
          <Navbar />
        </aside>
      )}

      <main className="flex-1 overflow-hidden relative flex flex-col">
        {!isFullscreen && <TopBar />}

        <div className="flex-1 overflow-hidden relative">
          <BackgroundEffects />
          <div className="bg-grid absolute inset-0 opacity-[0.03] pointer-events-none" />

          <div className={clsx('relative z-10 h-full', isFullscreen ? 'overflow-hidden' : 'overflow-y-auto')}>
            <AnimatePresence mode="popLayout">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeInOut' }}
                className={clsx('p-6 pb-4', isFullscreen && 'p-4 h-full')}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {!isFullscreen && (
          <footer>
            <div className="glass px-6 py-2 relative flex-shrink-0">
              <div className="relative flex items-center justify-between text-xs text-dark-400">
                <div className="flex items-center gap-4 whitespace-nowrap">
                  {isSessionActive && (
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-secondary-500 shadow-lg shadow-secondary-500/50 animate-pulse-soft" />
                      <span className="text-secondary-400 text-[11px] font-medium">{t('topbar.sessionActive')}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 text-dark-400">
                    <Zap className="w-3 h-3" />
                    <span>ErgoGuard v2.0</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 whitespace-nowrap">
                  <span className="text-dark-400">{t('topbar.tagline')}</span>
                  <div className="w-px h-3 bg-dark-700/50" />
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-secondary-500 shadow-lg shadow-secondary-500/50 animate-pulse-soft" />
                    <span className="text-secondary-400">{t('topbar.allSystems')}</span>
                  </div>
                </div>
              </div>
            </div>
          </footer>
        )}
      </main>
    </div>
  );
}
