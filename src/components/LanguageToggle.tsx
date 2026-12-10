import { Languages } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { LanguageMode } from '../i18n/types';

const OPTIONS: Array<{ value: LanguageMode; label: string; title: string }> = [
  { value: 'zh', label: '中文', title: '中文版 (Chinese)' },
  { value: 'bilingual', label: '双语', title: '中英双语对照 (ZH + EN)' },
  { value: 'en', label: 'EN', title: 'English Original' },
  { value: 'ja', label: '日文', title: '日本語版 (Japanese)' },
  { value: 'en-ja', label: '英日', title: '英日双语对照 (JA + EN)' },
  { value: 'zh-ja', label: '中日', title: '中日双语对照 (ZH + JA)' },
];

export default function LanguageToggle() {
  const { mode, setMode } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language mode switcher"
      className="inline-flex items-center rounded-full border border-slate-200 bg-white/95 p-1 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-800/95"
    >
      <span
        className="hidden pl-2 pr-1 text-slate-400 dark:text-slate-400 sm:inline-flex"
        aria-hidden="true"
      >
        <Languages className="h-3.5 w-3.5" />
      </span>
      {OPTIONS.map((opt) => {
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setMode(opt.value)}
            aria-pressed={active}
            title={opt.title}
            className={
              'rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-150 ' +
              (active
                ? 'bg-orange-400 text-white shadow-sm dark:bg-orange-500'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white')
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
