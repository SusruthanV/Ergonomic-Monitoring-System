import { motion } from 'framer-motion';
import { Camera, CameraOff, Play, Square, Activity, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { useI18n } from '../i18n';

interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isCameraActive: boolean;
  isSessionActive: boolean;
  error: string | null;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onStartSession: () => void;
  onStopSession: () => void;
}

export default function CameraView({
  videoRef,
  canvasRef,
  isCameraActive,
  isSessionActive,
  error,
  onStartCamera,
  onStopCamera,
  onStartSession,
  onStopSession,
}: CameraViewProps) {
  const { t } = useI18n();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={clsx(
        'glass-card-premium overflow-hidden transition-all duration-500',
        isSessionActive && 'glow-primary'
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-white/[0.04]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500/15 to-violet-500/10 flex items-center justify-center border border-primary-500/10">
              <Camera className="w-5 h-5 text-primary-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-dark-50">{t('analysis.camera.title')}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="relative">
                  <div
                    className={clsx(
                      'w-1.5 h-1.5 rounded-full',
                      isCameraActive ? 'bg-secondary-500' : 'bg-dark-500'
                    )}
                  />
                  {isCameraActive && <div className="absolute inset-0 w-1.5 h-1.5 rounded-full bg-secondary-500 animate-ping-slow opacity-75" />}
                </div>
                <span className="text-[11px] text-dark-400 font-medium">
                  {isCameraActive ? t('analysis.camera.active') : t('analysis.camera.inactive')}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isSessionActive && (
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="px-3 py-1.5 rounded-lg bg-primary-500/[0.08] text-primary-400 text-xs font-semibold flex items-center gap-1.5 border border-primary-500/15 shadow-lg shadow-primary-500/10"
              >
                <Activity className="w-3 h-3 animate-pulse-soft" />
                {t('analysis.camera.analyzing')}
                <Sparkles className="w-3 h-3" />
              </motion.span>
            )}
          </div>
        </div>
      </div>

      {/* Video Feed */}
      <div className="relative bg-dark-950 aspect-[4/3]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={clsx(
            'w-full h-full object-cover transition-opacity duration-500',
            !isCameraActive && 'hidden'
          )}
          style={{ transform: 'scaleX(-1)' }}
        />

        {/* HUD Overlay when active */}
        {isSessionActive && (
          <div className="absolute inset-0 pointer-events-none">
            {/* Corner brackets */}
            <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-primary-400/40 rounded-tl-lg" />
            <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-primary-400/40 rounded-tr-lg" />
            <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-primary-400/40 rounded-bl-lg" />
            <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-primary-400/40 rounded-br-lg" />

            {/* Scan line */}
            <div className="absolute inset-0 overflow-hidden opacity-10">
              <div className="w-full h-px bg-gradient-to-r from-transparent via-primary-400 to-transparent animate-scan-line" />
            </div>

            {/* Status text */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-dark-950/60 backdrop-blur-sm border border-primary-500/15">
              <span className="text-[10px] text-primary-300 font-medium tracking-wider">{t('analysis.camera.aiActive')}</span>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!isCameraActive && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-dark-400 gap-4">
            <div className="w-20 h-20 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center">
              <CameraOff className="w-10 h-10" />
            </div>
            <div className="text-center">
              <span className="text-sm font-medium block mb-1">{t('analysis.camera.notActive')}</span>
              <span className="text-xs text-dark-400">{t('analysis.camera.clickBelow')}</span>
            </div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-dark-400 gap-4 p-4">
            <div className="w-20 h-20 rounded-2xl bg-red-500/[0.08] border border-red-500/20 flex items-center justify-center">
              <CameraOff className="w-10 h-10 text-red-400/60" />
            </div>
            <span className="text-sm text-red-400/70 text-center">{error}</span>
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />

        {/* REC indicator */}
        {isSessionActive && (
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <div className="relative">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-lg shadow-red-500/50" />
              <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-red-500 animate-ping-slow opacity-75" />
            </div>
            <span className="text-[10px] text-red-400 font-bold bg-red-500/10 px-2 py-0.5 rounded-lg border border-red-500/20 tracking-wider">
              REC
            </span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="p-4">
        <div className="flex items-center gap-2">
          {!isCameraActive ? (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onStartCamera}
              className="btn-glow flex-1 py-3"
            >
              <Camera className="w-4 h-4" />
              {t('analysis.camera.start')}
            </motion.button>
          ) : (
            <>
              {!isSessionActive ? (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onStartSession}
                  className="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-secondary-500 to-emerald-600 hover:from-secondary-600 hover:to-emerald-700 text-white text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-secondary-500/25"
                >
                  <Play className="w-4 h-4" />
                  {t('analysis.camera.startAnalysis')}
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onStopSession}
                  className="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-red-500/25"
                >
                  <Square className="w-4 h-4" />
                  {t('analysis.camera.stopAnalysis')}
                </motion.button>
              )}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={onStopCamera}
                className="px-4 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.07] text-dark-300 text-sm font-medium transition-all border border-white/[0.06] hover:border-white/[0.1]"
              >
                <CameraOff className="w-4 h-4" />
              </motion.button>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
