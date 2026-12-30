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

interface CommandItem {
  id: string;
  label: string;
  icon: React.ElementType;
  path: string;
  shortcut?: string;
  category: string;
  keywords?: string[];
}

const commands: CommandItem[] = [
  { id: 'home', label: 'Home', icon: Home, path: '/', shortcut: 'G H', category: 'Navigation', keywords: ['home', 'start', 'main'] },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard', shortcut: 'G D', category: 'Navigation', keywords: ['dashboard', 'overview', 'stats'] },
  { id: 'analysis', label: 'Analysis', icon: Activity, path: '/analysis', shortcut: 'G A', category: 'Navigation', keywords: ['analysis', 'live', 'real-time', 'camera'] },
  { id: 'history', label: 'History', icon: Clock, path: '/history', shortcut: 'G T', category: 'Navigation', keywords: ['history', 'past', 'sessions', 'timeline'] },
  { id: 'achievements', label: 'Achievements', icon: Award, path: '/achievements', category: 'Navigation', keywords: ['achievements', 'badges', 'rewards', 'goals'] },
  { id: 'exercises', label: 'Exercises', icon: Dumbbell, path: '/exercises', category: 'Navigation', keywords: ['exercises', 'workout', 'stretch', 'posture'] },
  { id: 'consultation', label: 'Consultation', icon: Stethoscope, path: '/consultation', category: 'Navigation', keywords: ['consultation', 'doctor', 'hospital', 'clinic', 'nearby', 'location'] },
  { id: 'assistant', label: 'AI Assistant', icon: Bot, path: '/assistant', category: 'Navigation', keywords: ['assistant', 'ai', 'chat', 'bot', 'help', 'questions', 'advice'] },
  { id: 'compare', label: 'Compare Sessions', icon: GitCompareArrows, path: '/compare', category: 'Navigation', keywords: ['compare', 'comparison', 'sessions', 'diff'] },
  { id: 'reports', label: 'Reports', icon: FileText, path: '/reports', category: 'Navigation', keywords: ['reports', 'export', 'pdf', 'summary'] },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/settings', shortcut: 'G S', category: 'Navigation', keywords: ['settings', 'preferences', 'account', 'profile'] },
];

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const filtered = useMemo(() =>
    commands.filter((cmd) =>
      cmd.label.toLowerCase().includes(query.toLowerCase()) ||
      cmd.category.toLowerCase().includes(query.toLowerCase()) ||
      cmd.keywords?.some(k => k.toLowerCase().includes(query.toLowerCase()))
    ),
    [query]
  );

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
        aria-label="Open command palette"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <Search className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Search...</span>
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
              aria-label="Command palette"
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
                    placeholder="Search pages, features..."
                    className="flex-1 bg-transparent text-dark-50 text-sm outline-none placeholder-dark-400"
                    aria-label="Search commands"
                    autoComplete="off"
                  />
                  <button
                    onClick={() => setIsOpen(false)}
                    className="btn-icon p-1 rounded-lg"
                    aria-label="Close command palette"
                  >
                    <X className="w-4 h-4 text-dark-400" aria-hidden="true" />
                  </button>
                </div>

                <div className="max-h-[300px] overflow-y-auto py-2" role="listbox" aria-label="Commands">
                  {filtered.length === 0 ? (
                    <div className="px-5 py-8 text-center" role="option" aria-selected="false">
                      <Sparkles className="w-8 h-8 text-dark-400 mx-auto mb-2" aria-hidden="true" />
                      <p className="text-sm text-dark-400">No results found</p>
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
                          <span className="flex-1 text-sm font-medium">{cmd.label}</span>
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
                    <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-dark-700/80 font-mono">↑↓</kbd> Navigate</span>
                    <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-dark-700/80 font-mono">↵</kbd> Select</span>
                  </div>
                  <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-dark-700/80 font-mono">Esc</kbd> Close</span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
