import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import ScrollToTop from '../components/ScrollToTop';
import DarkModeToggle from '../components/DarkModeToggle';
import { useLanguage } from '../i18n/LanguageContext';
import { BilingualBlock, BilingualHeading } from '../i18n/Bilingual';

export default function Publisher() {
  const { t, pair } = useLanguage();

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">
      <DarkModeToggle />
      <div className="max-w-4xl mx-auto px-4 pt-20 pb-12 sm:px-6 sm:pt-14 lg:px-8">
        <Link
          to="/"
          onClick={() => sessionStorage.setItem('scrollToTab', 'publisher')}
          className="inline-flex items-center gap-2 text-orange-400 hover:text-orange-500 mb-8 transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          {t('common.backToHome')}
        </Link>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-12 text-center">
          <div className="flex justify-center mb-6">
            <div className="bg-orange-100 dark:bg-orange-500/15 p-6 rounded-full">
              <ExternalLink className="w-16 h-16 text-orange-500 dark:text-orange-400" />
            </div>
          </div>
          <BilingualHeading
            as="h1"
            {...pair('publisher.title')}
            className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-4"
          />
          <BilingualBlock
            {...pair('publisher.p1')}
            className="text-lg text-slate-600 dark:text-slate-300 mb-6"
            enClassName="text-left"
          />
          <BilingualBlock
            {...pair('publisher.p2')}
            className="text-slate-500 dark:text-slate-400"
            enClassName="text-left"
          />
        </div>
      </div>

      <ScrollToTop />
    </div>
  );
}
