import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';

import enCommon from './locales/en/common';
import enNav from './locales/en/nav';
import enAssistant from './locales/en/assistant';
import enAuth from './locales/en/auth';
import enHome from './locales/en/home';
import enDashboard from './locales/en/dashboard';
import enAnalysis from './locales/en/analysis';
import enHistory from './locales/en/history';
import enAchievements from './locales/en/achievements';
import enReports from './locales/en/reports';
import enExercises from './locales/en/exercises';
import enCompare from './locales/en/compare';
import enSettings from './locales/en/settings';
import enConsultation from './locales/en/consultation';
import enCards from './locales/en/cards';

import mlCommon from './locales/ml/common';
import mlNav from './locales/ml/nav';
import mlAssistant from './locales/ml/assistant';
import mlAuth from './locales/ml/auth';
import mlHome from './locales/ml/home';
import mlDashboard from './locales/ml/dashboard';
import mlAnalysis from './locales/ml/analysis';
import mlHistory from './locales/ml/history';
import mlAchievements from './locales/ml/achievements';
import mlReports from './locales/ml/reports';
import mlExercises from './locales/ml/exercises';
import mlCompare from './locales/ml/compare';
import mlSettings from './locales/ml/settings';
import mlConsultation from './locales/ml/consultation';
import mlCards from './locales/ml/cards';

import hiCommon from './locales/hi/common';
import hiNav from './locales/hi/nav';
import hiAssistant from './locales/hi/assistant';
import hiAuth from './locales/hi/auth';
import hiHome from './locales/hi/home';
import hiDashboard from './locales/hi/dashboard';
import hiAnalysis from './locales/hi/analysis';
import hiHistory from './locales/hi/history';
import hiAchievements from './locales/hi/achievements';
import hiReports from './locales/hi/reports';
import hiExercises from './locales/hi/exercises';
import hiCompare from './locales/hi/compare';
import hiSettings from './locales/hi/settings';
import hiConsultation from './locales/hi/consultation';
import hiCards from './locales/hi/cards';

export type Language = 'en' | 'ml' | 'hi';
type Dictionary = Record<string, string>;

export const LANGUAGE_STORAGE_KEY = 'ergoguard_language';

export const LANGUAGES: { code: Language; nativeLabel: string }[] = [
  { code: 'en', nativeLabel: 'English' },
  { code: 'ml', nativeLabel: 'മലയാളം' },
  { code: 'hi', nativeLabel: 'हिन्दी' },
];

const en: Dictionary = {
  ...enCommon,
  ...enNav,
  ...enAssistant,
  ...enAuth,
  ...enHome,
  ...enDashboard,
  ...enAnalysis,
  ...enHistory,
  ...enAchievements,
  ...enReports,
  ...enExercises,
  ...enCompare,
  ...enSettings,
  ...enConsultation,
  ...enCards,
};

const ml: Dictionary = {
  ...mlCommon,
  ...mlNav,
  ...mlAssistant,
  ...mlAuth,
  ...mlHome,
  ...mlDashboard,
  ...mlAnalysis,
  ...mlHistory,
  ...mlAchievements,
  ...mlReports,
  ...mlExercises,
  ...mlCompare,
  ...mlSettings,
  ...mlConsultation,
  ...mlCards,
};

const hi: Dictionary = {
  ...hiCommon,
  ...hiNav,
  ...hiAssistant,
  ...hiAuth,
  ...hiHome,
  ...hiDashboard,
  ...hiAnalysis,
  ...hiHistory,
  ...hiAchievements,
  ...hiReports,
  ...hiExercises,
  ...hiCompare,
  ...hiSettings,
  ...hiConsultation,
  ...hiCards,
};

const dictionaries: Record<Language, Dictionary> = { en, ml, hi };

export const INTL_LOCALES: Record<Language, string> = {
  en: 'en-IN',
  ml: 'ml-IN',
  hi: 'hi-IN',
};

function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'ml' || value === 'hi';
}

export function getStoredLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(stored) ? stored : 'en';
  } catch {
    return 'en';
  }
}

interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getStoredLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // ignore storage errors
    }
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    if (isLanguage(next)) {
      setLanguageState(next);
    }
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const template = dictionaries[language][key] ?? en[key] ?? key;
      if (!params) return template;
      return template.replace(/\{(\w+)\}/g, (match, name) =>
        params[name] !== undefined ? String(params[name]) : match
      );
    },
    [language]
  );

  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
