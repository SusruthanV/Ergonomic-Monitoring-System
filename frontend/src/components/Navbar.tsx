import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Home,
  LayoutDashboard,
  Activity,
  Clock,
  Award,
  FileText,
  Settings,
  Brain,
  LogOut,
  User,
  Dumbbell,
  GitCompareArrows,
  Sparkles,
  Stethoscope,
  Bot,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { useStore } from '../store/useStore';
import { useI18n } from '../i18n';

const navItems = [
  { to: '/', labelKey: 'nav.home', icon: Home, accent: 'from-blue-400 to-indigo-500' },
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard, accent: 'from-violet-400 to-purple-500' },
  { to: '/analysis', labelKey: 'nav.analysis', icon: Activity, accent: 'from-emerald-400 to-teal-500' },
  { to: '/history', labelKey: 'nav.history', icon: Clock, accent: 'from-amber-400 to-orange-500' },
  { to: '/achievements', labelKey: 'nav.achievements', icon: Award, accent: 'from-yellow-400 to-amber-500' },
  { to: '/exercises', labelKey: 'nav.exercises', icon: Dumbbell, accent: 'from-pink-400 to-rose-500' },
  { to: '/consultation', labelKey: 'nav.consultation', icon: Stethoscope, accent: 'from-teal-400 to-emerald-500' },
  { to: '/assistant', labelKey: 'nav.assistant', icon: Bot, accent: 'from-fuchsia-400 to-purple-500' },
  { to: '/compare', labelKey: 'nav.compare', icon: GitCompareArrows, accent: 'from-cyan-400 to-blue-500' },
  { to: '/reports', labelKey: 'nav.reports', icon: FileText, accent: 'from-indigo-400 to-blue-500' },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings, accent: 'from-slate-400 to-gray-500' },
];

export default function Navbar() {
  const navigate = useNavigate();
  const { user, logout } = useStore();
  const { t } = useI18n();

  const handleLogout = () => {
    logout();
    toast.success(t('nav.logoutSuccess'));
    navigate('/login');
  };

  return (
    <nav className="flex flex-col h-full p-4 relative z-10">
      <div className="flex items-center gap-3 px-3 py-4 mb-6 flex-shrink-0">
        <div className="relative group cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 via-violet-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/30 group-hover:shadow-primary-500/50 transition-all duration-300 group-hover:scale-105">
            <Brain className="w-6 h-6 text-white" />
          </div>
          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-primary-500/25 to-violet-500/25 blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <motion.div
            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-gradient-to-br from-secondary-400 to-emerald-500 flex items-center justify-center shadow-lg shadow-secondary-500/30"
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Sparkles className="w-2 h-2 text-white" />
          </motion.div>
        </div>
        <div className="min-w-0">
          <span className="text-xl font-bold block leading-tight">
            <span className="gradient-text-premium">Ergo</span>
            <span className="text-dark-50/80">Guard</span>
          </span>
          <span className="text-[10px] text-dark-400 font-medium tracking-wider uppercase">{t('nav.tagline')}</span>
        </div>
      </div>

      <div className="mb-4 px-3">
        <div className="premium-divider" />
      </div>

      <div className="flex-1 space-y-0.5 overflow-y-auto min-h-0 scrollbar-thin">
        {navItems.map((item, index) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              clsx(
                'sidebar-item group',
                isActive
                  ? 'active text-dark-50'
                  : 'text-dark-400 hover:text-dark-200'
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute left-0 w-[3px] h-7 rounded-r-full bg-gradient-to-b from-primary-400 to-violet-500 shadow-lg shadow-primary-500/30"
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                )}
                <div className={clsx(
                  'w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 relative z-10',
                  isActive
                    ? 'bg-gradient-to-br shadow-lg ' + item.accent + ' text-white'
                    : 'bg-transparent group-hover:bg-dark-800/60'
                )}>
                  <item.icon
                    className={clsx(
                      'w-[18px] h-[18px] transition-all duration-300',
                      isActive && 'drop-shadow-[0_0_6px_rgba(255,255,255,0.4)]'
                    )}
                  />
                </div>
                <span className="relative z-10 text-[13px]">{t(item.labelKey)}</span>
                {isActive && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-400 shadow-lg shadow-primary-400/50 relative z-10"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>

      <div className="mt-2 mb-2 px-3">
        <div className="premium-divider" />
      </div>

      {user && (
        <div className="px-3 py-3 mb-2 glass-card-premium rounded-2xl relative overflow-hidden flex-shrink-0 cursor-pointer" onClick={() => navigate('/settings')}>
          <div className="absolute inset-0 bg-gradient-to-r from-primary-500/[0.04] to-violet-500/[0.02] pointer-events-none" />
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500/25 to-violet-600/25 flex items-center justify-center border border-primary-500/15 flex-shrink-0 shadow-lg shadow-primary-500/10">
              <User className="w-4.5 h-4.5 text-primary-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-dark-50 truncate">{user.name}</p>
              <p className="text-[11px] text-dark-400 truncate">{user.email}</p>
            </div>
          </div>
        </div>
      )}

      <div className="px-3 py-2 flex-shrink-0">
        <button
          onClick={handleLogout}
          className="sidebar-item w-full text-dark-400 hover:text-red-400 group"
        >
          <div className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:bg-red-500/10">
            <LogOut className="w-[18px] h-[18px]" />
          </div>
          <span className="text-[13px]">{t('nav.signOut')}</span>
        </button>
      </div>
    </nav>
  );
}
