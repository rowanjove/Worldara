'use client';

import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { locales, type LocaleKey, type Translations } from '../locales';

interface I18nContextValue {
  locale: LocaleKey;
  setLocale: (locale: LocaleKey) => void;
  t: Translations;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'zh-CN',
  setLocale: () => {},
  t: locales['zh-CN'],
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleKey>('zh-CN');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('worldara_locale') as LocaleKey | null;
      if (saved && (saved === 'zh-CN' || saved === 'en-US')) {
        setLocaleState(saved);
        document.documentElement.lang = saved;
      } else if (navigator.language.startsWith('en')) {
        setLocaleState('en-US');
        document.documentElement.lang = 'en-US';
      }
    } catch {
      // localStorage may fail in restricted sandbox
    }
  }, []);

  const setLocale = (newLocale: LocaleKey) => {
    setLocaleState(newLocale);
    try {
      localStorage.setItem('worldara_locale', newLocale);
      document.documentElement.lang = newLocale;
    } catch {
      // ignore
    }
  };

  const t = locales[locale] || locales['zh-CN'];

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
