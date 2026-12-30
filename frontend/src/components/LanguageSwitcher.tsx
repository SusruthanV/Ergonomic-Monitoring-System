import { ChevronDown, Globe } from 'lucide-react';
import clsx from 'clsx';
import { LANGUAGES, useI18n } from '../i18n';
import type { Language } from '../i18n';

interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
}

export default function LanguageSwitcher({ compact = false, className }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useI18n();

  return (
    <label
      className={clsx('relative inline-flex items-center gap-1.5', className)}
      title={t('lang.select')}
    >
      <Globe className="w-3.5 h-3.5 text-dark-400 flex-shrink-0" />
      <span className="sr-only">{t('lang.select')}</span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value as Language)}
        aria-label={t('lang.select')}
        className={clsx(
          'bg-dark-800/60 border border-dark-700/50 rounded-lg text-dark-200 focus:outline-none focus:border-primary-500/50 cursor-pointer appearance-none transition-colors hover:border-primary-500/30',
          compact ? 'text-[11px] px-2 py-1 pr-6' : 'text-xs px-2.5 py-1.5 pr-7'
        )}
      >
        {LANGUAGES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.nativeLabel}
          </option>
        ))}
      </select>
      <ChevronDown
        className={clsx(
          'text-dark-400 pointer-events-none absolute',
          compact ? 'w-2.5 h-2.5 right-1.5' : 'w-3 h-3 right-2'
        )}
      />
    </label>
  );
}
