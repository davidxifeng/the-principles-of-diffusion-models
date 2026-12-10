import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileWarning } from 'lucide-react';
import DarkModeToggle from '../components/DarkModeToggle';
import { useLanguage } from '../i18n/LanguageContext';
import { BilingualBlock, BilingualHeading } from '../i18n/Bilingual';

const ERRATA_URL = '/assets/errata.pdf';

function formatDate(d: Date, locale: 'zh' | 'en' | 'ja') {
  const intlLocale = locale === 'zh' ? 'zh-CN' : locale === 'ja' ? 'ja-JP' : 'en-US';
  return d.toLocaleDateString(intlLocale, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export default function Errata() {
  const { t, pair, uiLocale } = useLanguage();
  const [lastModified, setLastModified] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadLastModified() {
      setError(null);

      try {
        const bust = `?v=${Date.now()}`;

        let res = await fetch(`${ERRATA_URL}${bust}`, {
          method: 'HEAD',
          cache: 'no-store',
        });

        if (!res.ok || !res.headers.get('last-modified')) {
          res = await fetch(`${ERRATA_URL}${bust}`, {
            method: 'GET',
            headers: { Range: 'bytes=0-0' },
            cache: 'no-store',
          });
        }

        const lm = res.headers.get('last-modified');
        if (!lm) throw new Error('Missing Last-Modified header for errata.pdf');

        const date = new Date(lm);
        if (Number.isNaN(date.getTime()))
          throw new Error('Invalid Last-Modified date');

        if (!cancelled) setLastModified(date);
      } catch (e: unknown) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : '';
          setError(msg || t('errata.detectError'));
        }
      }
    }

    loadLastModified();
    return () => {
      cancelled = true;
    };
  }, [t]);

  const daysAgo = useMemo(() => {
    if (!lastModified) return null;
    const now = new Date();
    const ms = now.getTime() - lastModified.getTime();
    return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24)));
  }, [lastModified]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <DarkModeToggle />

      <div className="mx-auto max-w-5xl px-4 pt-20 pb-10 sm:pt-12">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-orange-400 hover:text-orange-500 dark:text-orange-300 dark:hover:text-orange-400 mb-8 transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          {t('common.backToHome')}
        </Link>

        <div className="mt-6 flex items-center gap-5">
          <div className="bg-orange-100 p-6 rounded-full dark:bg-orange-500/15">
            <FileWarning className="w-16 h-16 text-orange-500 dark:text-orange-400" />
          </div>

          <BilingualHeading
            as="h1"
            {...pair('errata.title')}
            className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
          />
        </div>

        <BilingualBlock
          {...pair('errata.intro')}
          className="mt-4 max-w-2xl text-base leading-relaxed text-slate-700 dark:text-slate-300"
        />

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <a
            href={ERRATA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 rounded-xl p-3 hover:bg-slate-50 dark:hover:bg-slate-800/60"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t('errata.pdfTitle')}
                </p>
                <span className="rounded-md bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
                  {t('errata.pdfBadge')}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {t('errata.pdfSubtitle')}
              </p>
            </div>

            <div className="text-sm font-medium text-orange-600 group-hover:underline dark:text-orange-400">
              {t('common.open')}
            </div>
          </a>

          <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {lastModified ? (
                <>
                  {t('errata.lastUpdated')}{' '}
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatDate(lastModified, uiLocale)}
                  </span>
                  {daysAgo !== null && (
                    <span className="ml-2 text-slate-500 dark:text-slate-500">
                      {t(
                        daysAgo === 1
                          ? 'errata.daysAgoOne'
                          : 'errata.daysAgoMany',
                        { days: daysAgo },
                      )}
                    </span>
                  )}
                </>
              ) : error ? (
                <>
                  {t('errata.lastUpdated')}{' '}
                  <span className="text-rose-600 dark:text-rose-400">
                    {error}
                  </span>
                </>
              ) : (
                <>
                  {t('errata.lastUpdated')} {t('errata.loading')}
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
