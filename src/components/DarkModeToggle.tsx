import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import LanguageToggle from './LanguageToggle';
import { useLanguage } from '../i18n/LanguageContext';

export default function DarkModeToggle() {
  const [isDark, setIsDark] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    const stored = localStorage.getItem('darkMode');
    const isDarkMode = stored === 'true';
    setIsDark(isDarkMode);
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDark = () => {
    const newDark = !isDark;
    setIsDark(newDark);
    if (newDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('darkMode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('darkMode', 'false');
    }
  };

  return (
    <div className="fixed top-4 right-4 z-50 flex items-center gap-2 sm:top-5 sm:right-6">
      <LanguageToggle />
      <button
        type="button"
        onClick={toggleDark}
        className="rounded-full border border-slate-200 bg-white/95 p-2.5 shadow-lg backdrop-blur transition-all duration-200 hover:shadow-xl dark:border-slate-700 dark:bg-slate-800/95"
        aria-label={t('common.toggleDarkMode')}
        title={t('common.toggleDarkMode')}
      >
        {isDark ? (
          <Sun className="h-5 w-5 text-orange-400" />
        ) : (
          <Moon className="h-5 w-5 text-slate-700" />
        )}
      </button>
    </div>
  );
}
