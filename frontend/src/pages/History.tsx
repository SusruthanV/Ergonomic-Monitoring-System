import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Search,
  X,
  Award,
  Trash2,
  Download,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  FileText,
  Save,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { api } from '../services/api';
import { formatISTDate, formatISTDateOnly } from '../utils/dates';
import ActivityTimeline from '../components/ActivityTimeline';
import type { SessionSummary } from '../types';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { useI18n } from '../i18n';

const ITEMS_PER_PAGE = 10;

export default function History() {
  const { t } = useI18n();
  const { sessions, setSessions } = useStore();
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedSession, setSelectedSession] = useState<SessionSummary | null>(null);
  const [sessionDetail, setSessionDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [sessionNotes, setSessionNotes] = useState<string>('');
  const [savingNotes, setSavingNotes] = useState(false);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const data = await api.fetchSessions();
      setSessions(data?.sessions || data || []);
    } catch (err: any) {
      toast.error(err?.message || t('history.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const filteredSessions = sessions.filter((s) => {
    if (!search) return true;
    const q = search.toLowerCase();
    try {
      const date = formatISTDateOnly(s.created_at);
      return (
        date.toLowerCase().includes(q) ||
        s.id.toString().includes(q) ||
        s.overall_score.toString().includes(q) ||
        (s.notes && s.notes.toLowerCase().includes(q))
      );
    } catch {
      return false;
    }
  });

  const totalPages = Math.ceil(filteredSessions.length / ITEMS_PER_PAGE);
  const paginatedSessions = filteredSessions.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const handleSessionClick = async (session: SessionSummary) => {
    setSelectedSession(session);
    setLoadingDetail(true);
    setSessionDetail(null);
    setSessionNotes(session.notes || '');
    try {
      const detail = await api.fetchSessionDetail(session.id);
      setSessionDetail(detail);
      if (detail.notes) setSessionNotes(detail.notes);
    } catch (err: any) {
      toast.error(err?.message || t('history.detailFailed'));
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteSession(id);
      setSessions(sessions.filter((s) => s.id !== id));
      toast.success(t('history.sessionDeleted'));
      if (selectedSession?.id === id) {
        setSelectedSession(null);
        setSessionDetail(null);
      }
    } catch (err: any) {
      toast.error(err?.message || t('history.deleteFailed'));
    } finally {
      setConfirmDelete(null);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedSession) return;
    setSavingNotes(true);
    try {
      await api.updateSessionNotes(selectedSession.id, sessionNotes || null);
      setSessions(sessions.map((s) =>
        s.id === selectedSession.id ? { ...s, notes: sessionNotes || null } : s
      ));
      toast.success(t('history.notesSaved'));
    } catch (err: any) {
      toast.error(err?.message || t('history.notesSaveFailed'));
    } finally {
      setSavingNotes(false);
    }
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(sessions, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ergoguard-sessions-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t('history.exportedJson'));
  };

  const handleExportCsv = () => {
    const headers = [
      t('history.csv.id'),
      t('history.csv.date'),
      t('history.csv.duration'),
      t('history.csv.overallScore'),
      t('history.csv.postureScore'),
      t('history.csv.blinkScore'),
      t('history.csv.riskScore'),
      t('history.csv.notes'),
    ];
    const rows = sessions.map((s) => [
      s.id,
      formatISTDateOnly(s.created_at),
      s.duration_minutes.toFixed(1),
      s.overall_score.toFixed(1),
      (s as any).avg_posture_score?.toFixed(1) ?? '',
      (s as any).avg_eye_blink_score?.toFixed(1) ?? '',
      (s as any).avg_disease_risk_score?.toFixed(1) ?? '',
      `"${(s.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ergoguard-sessions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t('history.exportedCsv'));
  };

  return (
    <div className="min-h-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-dark-50 flex items-center gap-3">
            <Clock className="w-6 h-6 text-primary-400" />
            {t('history.title')}
          </h1>
          <p className="text-sm text-dark-400 mt-1">
            {t('history.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="btn-secondary px-4 py-2 text-sm"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={handleExport}
            className="btn-secondary px-4 py-2 text-sm"
          >
            <Download className="w-4 h-4" />
            JSON
          </button>
        </div>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder={t('history.searchPlaceholder')}
          className="input-premium pl-11 pr-10"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton h-20 rounded-xl" />
              ))}
            </div>
          ) : (
            <>
              <ActivityTimeline
                sessions={paginatedSessions}
                onSessionClick={handleSessionClick}
                onDeleteSession={(id) => setConfirmDelete(id)}
              />

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-4">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-2 rounded-lg text-dark-400 hover:text-dark-50 hover:bg-white/[0.04] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-dark-400 font-medium">
                    {t('history.pageOf', { page, totalPages })}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="p-2 rounded-lg text-dark-400 hover:text-dark-50 hover:bg-white/[0.04] disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        <AnimatePresence mode="wait">
          {selectedSession ? (
            <motion.div
              key={selectedSession.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="glass-card"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-dark-50">
                  {t('history.sessionNumber', { id: selectedSession.id })}
                </h3>
                <button
                  onClick={() => setSelectedSession(null)}
                  className="text-dark-400 hover:text-dark-50 transition-colors duration-300 ease-out"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {loadingDetail ? (
                <div className="space-y-3">
                  <div className="skeleton h-16 rounded-xl" />
                  <div className="skeleton h-16 rounded-xl" />
                  <div className="skeleton h-16 rounded-xl" />
                </div>
              ) : sessionDetail ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.04]">
                    <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center">
                      <Award className="w-5 h-5 text-primary-400" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-dark-50">
                        {sessionDetail.overall_score?.toFixed(0) || selectedSession.overall_score.toFixed(0)}
                      </div>
                      <div className="text-xs text-dark-400">{t('history.overallScore')}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="glass rounded-xl p-3">
                      <div className="text-xs text-dark-400">{t('history.duration')}</div>
                      <div className="text-sm font-semibold text-dark-50">
                        {t('history.durationMin', { value: selectedSession.duration_minutes.toFixed(1) })}
                      </div>
                    </div>
                    <div className="glass rounded-xl p-3">
                      <div className="text-xs text-dark-400">{t('history.date')}</div>
                      <div className="text-sm font-semibold text-dark-50">
                        {formatISTDate(selectedSession.created_at)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="glass rounded-xl p-2.5 text-center">
                      <div className="text-[10px] text-dark-400">{t('history.posture')}</div>
                      <div className="text-sm font-bold text-primary-400">
                        {sessionDetail.posture_score?.toFixed(0) || t('common.notAvailable')}
                      </div>
                    </div>
                    <div className="glass rounded-xl p-2.5 text-center">
                      <div className="text-[10px] text-dark-400">{t('history.eyeBlink')}</div>
                      <div className="text-sm font-bold text-secondary-400">
                        {sessionDetail.eye_blink_score?.toFixed(0) || t('common.notAvailable')}
                      </div>
                    </div>
                    <div className="glass rounded-xl p-2.5 text-center">
                      <div className="text-[10px] text-dark-400">{t('history.risk')}</div>
                      <div className="text-sm font-bold text-accent-400">
                        {sessionDetail.disease_risk_score?.toFixed(0) || t('common.notAvailable')}
                      </div>
                    </div>
                  </div>

                  <div className="glass rounded-xl p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-dark-400" />
                        <span className="text-xs text-dark-400 font-medium">{t('history.sessionNotes')}</span>
                      </div>
                      <button
                        onClick={handleSaveNotes}
                        disabled={savingNotes}
                        className={clsx(
                          'flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all',
                          savingNotes
                            ? 'text-dark-400 cursor-not-allowed'
                            : 'text-primary-400 hover:bg-primary-500/10'
                        )}
                      >
                        <Save className="w-3 h-3" />
                        {savingNotes ? t('history.saving') : t('common.save')}
                      </button>
                    </div>
                    <textarea
                      value={sessionNotes}
                      onChange={(e) => setSessionNotes(e.target.value)}
                      placeholder={t('history.notesPlaceholder')}
                      rows={3}
                      className="w-full px-3 py-2 rounded-lg bg-dark-900/50 border border-dark-700/50 text-sm text-dark-50 placeholder-dark-400 focus:outline-none focus:border-primary-500/50 resize-none transition-all"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-sm text-dark-400 text-center py-8">{t('history.noDetail')}</p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glass-card flex flex-col items-center justify-center py-16"
            >
              <Clock className="w-16 h-16 text-dark-400 mb-4" />
              <p className="text-sm text-dark-400">{t('history.selectSession')}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {confirmDelete !== null && (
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
                <AlertTriangle className="w-6 h-6 text-red-400" />
                <h3 className="text-lg font-semibold text-dark-50">{t('history.deleteTitle')}</h3>
              </div>
              <p className="text-sm text-dark-300 mb-6">
                {t('history.deleteDesc')}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 px-4 py-2.5 rounded-xl glass glass-hover text-sm font-medium text-dark-300"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={() => handleDelete(confirmDelete)}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium flex items-center justify-center gap-2 transition-all duration-300 ease-out"
                >
                  <Trash2 className="w-4 h-4" />
                  {t('common.delete')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
