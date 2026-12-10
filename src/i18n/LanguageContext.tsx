import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { LanguageMode } from './types';
import uiEn from './locales/ui.en.json';
import uiZh from './locales/ui.zh.json';

type UiDict = Record<string, string>;

const STORAGE_KEY = 'site_lang_mode';

function parseLangFromLocation(): LanguageMode | null {
  if (typeof window === 'undefined') return null;

  const checkParams = (raw: string): LanguageMode | null => {
    const params = new URLSearchParams(raw);
    const val = params.get('lang');
    if (val === 'zh' || val === 'bilingual' || val === 'en') return val;
    return null;
  };

  const fromSearch = checkParams(window.location.search);
  if (fromSearch) return fromSearch;

  const hash = window.location.hash || '';
  const qIdx = hash.indexOf('?');
  if (qIdx >= 0) {
    const fromHash = checkParams(hash.slice(qIdx + 1));
    if (fromHash) return fromHash;
  }

  return null;
}

function getInitialMode(): LanguageMode {
  if (typeof window === 'undefined') return 'zh';

  const fromUrl = parseLangFromLocation();
  if (fromUrl) return fromUrl;

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'zh' || stored === 'bilingual' || stored === 'en') {
      return stored;
    }
  } catch {
    // storage may be unavailable
  }

  return 'zh';
}

function interpolate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`,
  );
}

interface LanguageContextValue {
  mode: LanguageMode;
  setMode: (mode: LanguageMode) => void;
  isZh: boolean;
  isBilingual: boolean;
  isEn: boolean;
  /** Effective locale for UI chrome and interactive iframes ('zh' in zh/bilingual, 'en' in en) */
  uiLocale: 'zh' | 'en';
  /** Translate a UI key (returns ZH in zh/bilingual, EN in en) */
  t: (key: string, params?: Record<string, string | number>) => string;
  /** Get both EN and ZH strings for BilingualBlock / BilingualHeading */
  pair: (
    key: string,
    params?: Record<string, string | number>,
  ) => { en: string; zh: string };
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const enDict: UiDict = uiEn;
const zhDict: UiDict = uiZh;

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<LanguageMode>(getInitialMode);

  const setMode = (next: LanguageMode) => {
    setModeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    const uiLocale: 'zh' | 'en' = mode === 'en' ? 'en' : 'zh';
    document.documentElement.lang = uiLocale === 'zh' ? 'zh-CN' : 'en';
    document.documentElement.dataset.langMode = mode;

    const titleKey = mode === 'en' ? 'site.title' : 'site.title';
    const nextTitle =
      mode === 'en'
        ? enDict[titleKey] || 'The Principles of Diffusion Models'
        : mode === 'bilingual'
          ? `${zhDict[titleKey] || '扩散模型原理'} · ${enDict[titleKey] || 'The Principles of Diffusion Models'}`
          : zhDict[titleKey] || '扩散模型原理';
    document.title = nextTitle;

    // Broadcast live language switch to all embedded interactive panel iframes
    const iframes = document.querySelectorAll<HTMLIFrameElement>('iframe');
    iframes.forEach((frame) => {
      try {
        frame.contentWindow?.postMessage(
          { type: 'site-lang-change', lang: uiLocale, mode },
          '*',
        );
      } catch {
        // ignore cross-origin iframes (e.g. Twitter embed)
      }
    });
  }, [mode]);

  const value = useMemo<LanguageContextValue>(() => {
    const uiLocale: 'zh' | 'en' = mode === 'en' ? 'en' : 'zh';

    const t = (key: string, params?: Record<string, string | number>) => {
      const raw =
        uiLocale === 'en'
          ? enDict[key] ?? zhDict[key] ?? key
          : zhDict[key] ?? enDict[key] ?? key;
      return interpolate(raw, params);
    };

    const pair = (key: string, params?: Record<string, string | number>) => ({
      en: interpolate(enDict[key] ?? key, params),
      zh: interpolate(zhDict[key] ?? enDict[key] ?? key, params),
    });

    return {
      mode,
      setMode,
      isZh: mode === 'zh',
      isBilingual: mode === 'bilingual',
      isEn: mode === 'en',
      uiLocale,
      t,
      pair,
    };
  }, [mode]);

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
