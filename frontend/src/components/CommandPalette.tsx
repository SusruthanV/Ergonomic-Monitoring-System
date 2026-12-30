import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  Home,
  LayoutDashboard,
  Activity,
  Clock,
  Award,
  FileText,
  Settings,
  Dumbbell,
  GitCompareArrows,
  X,
  ArrowRight,
  Sparkles,
  Command,
  Check,
  Stethoscope,
  Bot,
} from 'lucide-react';
import { useI18n } from '../i18n';

interface CommandItem {
  id: string;
  labelKey: string;
  icon: React.ElementType;
  path: string;
  shortcut?: string;
  categoryKey: string;
  keywords?: string[];
}

const commands: CommandItem[] = [
  { id: 'home', labelKey: 'nav.home', icon: Home, path: '/', shortcut: 'G H', categoryKey: 'palette.categoryNavigation', keywords: ['home', 'start', 'main'] },
  { id: 'dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard, path: '/dashboard', shortcut: 'G D', categoryKey: 'palette.categoryNavigation', keywords: ['dashboard', 'overview', 'stats'] },
  { id: 'analysis', labelKey: 'nav.analysis', icon: Activity, path: '/analysis', shortcut: 'G A', categoryKey: 'palette.categoryNavigation', keywords: ['analysis', 'live', 'real-time', 'camera'] },
  { id: 'history', labelKey: 'nav.history', icon: Clock, path: '/history', shortcut: 'G T', categoryKey: 'palette.categoryNavigation', keywords: ['history', 'past', 'sessions', 'timeline'] },
  { id: 'achievements', labelKey: 'nav.achievements', icon: Award, path: '/achievements', categoryKey: 'palette.categoryNavigation', keywords: ['achievements', 'badges', 'rewards', 'goals'] },
  { id: 'exercises', labelKey: 'nav.exercises', icon: Dumbbell, path: '/exercises', categoryKey: 'palette.categoryNavigation', keywords: ['exercises', 'workout', 'stretch', 'posture'] },
  { id: 'consultation', labelKey: 'nav.consultation', icon: Stethoscope, path: '/consultation', categoryKey: 'palette.categoryNavigation', keywords: ['consultation', 'doctor', 'hospital', 'clinic', 'nearby', 'location'] },
  { id: 'assistant', labelKey: 'nav.assistant', icon: Bot, path: '/assistant', categoryKey: 'palette.categoryNavigation', keywords: ['assistant', 'ai', 'chat', 'bot', 'help', 'questions', 'advice'] },
  { id: 'compare', labelKey: 'nav.compareSessions', icon: GitCompareArrows, path: '/compare', categoryKey: 'palette.categoryNavigation', keywords: ['compare', 'comparison', 'sessions', 'diff'] },
  { id: 'reports', labelKey: 'nav.reports', icon: FileText, path: '/reports', categoryKey: 'palette.categoryNavigation', keywords: ['reports', 'export', 'pdf', 'summary'] },
  { id: 'settings', labelKey: 'nav.settings', icon: Settings, path: '/settings', shortcut: 'G S', categoryKey: 'palette.categoryNavigation', keywords: ['settings', 'preferences', 'account', 'profile'] },
];

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useI18n();

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return commands.filter((cmd) => {
      const label = t(cmd.labelKey);
      const category = t(cmd.categoryKey);
      const translatedKeywords = t('palette.keywords');
      return (
        label.toLowerCase().includes(q) ||
        category.toLowerCase().includes(q) ||
        translatedKeywords.toLowerCase().includes(q) ||
        cmd.keywords?.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, t]);

  const isCurrentPath = (path: string) => location.pathname === path;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      previousActiveElement.current?.focus();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleSelect = useCallback(
    (path: string) => {
      navigate(path);
      setIsOpen(false);
    },
    [navigate]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      handleSelect(filtered[selectedIndex].path);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setIsOpen(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="btn-ghost text-xs px-3 py-1.5 gap-2"
        aria-label={t('palette.searchLabel')}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <Search className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{t('common.search')}...</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-dark-800/80 text-dark-400 font-mono text-[10px] border border-dark-700/50">
          <Command className="w-2.5 h-2.5" />K
        </kbd>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 bg-dark-950/60 backdrop-blur-sm z-[100]"
              onClick={handleOverlayClick}
              role="presentation"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -20 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-lg z-[101]"
              role="dialog"
              aria-modal="true"
              aria-label={t('palette.dialogLabel')}
            >
              <div className="glass-ultra rounded-2xl overflow-hidden shadow-premium-lg">
                <div className="flex items-center gap-3 px-5 py-4 border-b border-dark-700/50">
                  <Search className="w-5 h-5 text-primary-400" aria-hidden="true" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={t('palette.placeholder')}
                    className="flex-1 bg-transparent text-dark-50 text-sm outline-none placeholder-dark-400"
                    aria-label={t('palette.searchCommands')}
                    autoComplete="off"
                  />
                  <button
                    onClick={() => setIsOpen(false)}
                    className="btn-icon p-1 rounded-lg"
                    aria-label={`${t('palette.close')} ${t('palette.dialogLabel')}`}
                  >
                    <X className="w-4 h-4 text-dark-400" aria-hidden="true" />
                  </button>
                </div>

                <div className="max-h-[300px] overflow-y-auto py-2" role="listbox" aria-label={t('palette.commands')}>
                  {filtered.length === 0 ? (
                    <div className="px-5 py-8 text-center" role="option" aria-selected="false">
                      <Sparkles className="w-8 h-8 text-dark-400 mx-auto mb-2" aria-hidden="true" />
                      <p className="text-sm text-dark-400">{t('palette.noResults')}</p>
                    </div>
                  ) : (
                    filtered.map((cmd, index) => {
                      const Icon = cmd.icon;
                      const isSelected = index === selectedIndex;
                      const isCurrent = isCurrentPath(cmd.path);
                      return (
                        <button
                          key={cmd.id}
                          onClick={() => handleSelect(cmd.path)}
                          onMouseEnter={() => setSelectedIndex(index)}
                          className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-all duration-150 ${
                            isSelected
                              ? 'bg-primary-500/10 text-dark-50'
                              : 'text-dark-300 hover:bg-white/[0.03]'
                          }`}
                          role="option"
                          aria-selected={isSelected}
                          aria-current={isCurrent ? 'page' : undefined}
                          id={`command-${cmd.id}`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'bg-primary-500/15'
                                : 'bg-white/[0.04]'
                            }`}
                            aria-hidden="true"
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="flex-1 text-sm font-medium">{t(cmd.labelKey)}</span>
                          {isCurrent && (
                            <Check className="w-4 h-4 text-secondary-400" aria-hidden="true" />
                          )}
                          {cmd.shortcut && (
                            <span className="text-[10px] text-dark-400 font-mono">{cmd.shortcut}</span>
                          )}
                          <ArrowRight
                            className={`w-3.5 h-3.5 transition-all ${
                              isSelected ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="px-5 py-2.5 border-t border-dark-700/50 flex items-center justify-between text-[10px] text-dark-400">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-dark-700/80 font-mono">↑↓</kbd> {t('palette.navigate')}</span>
                    <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-dark-700/80 font-mono">↵</kbd> {t('palette.select')}</span>
                  </div>
                  <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-dark-700/80 font-mono">Esc</kbd> {t('palette.close')}</span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
