import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import ScrollToTop from '../components/ScrollToTop';
import DarkModeToggle from '../components/DarkModeToggle';
import { useLanguage } from '../i18n/LanguageContext';
import { BilingualBlock, BilingualHeading } from '../i18n/Bilingual';

export default function TeachingGuide() {
  const { t, pair } = useLanguage();

  const blogLinks = [
    {
      href: '/blog',
      internal: true,
      className:
        'text-orange-400 hover:text-orange-500 dark:text-orange-300 dark:hover:text-orange-400 underline underline-offset-2',
    },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">
      <DarkModeToggle />
      <div className="max-w-4xl mx-auto px-4 pt-20 pb-8 sm:px-6 sm:pt-12 lg:px-8">
        <Link
          to="/"
          onClick={() => sessionStorage.setItem('scrollToTab', 'teaching')}
          className="inline-flex items-center gap-2 text-orange-400 hover:text-orange-500 mb-8 transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          {t('common.backToHome')}
        </Link>

        <article className="prose prose-lg prose-slate max-w-none">
          <header className="mb-12 pb-8">
            <BilingualHeading
              as="h1"
              {...pair('teaching.title')}
              className="text-4xl font-bold text-slate-900 dark:text-white mb-4 leading-tight"
            />
            <BilingualBlock
              {...pair('teaching.intro1')}
              className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed"
            />
            <BilingualBlock
              {...pair('teaching.intro2')}
              links={blogLinks}
              className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed mt-4"
            />
          </header>

          <div className="space-y-8">
            <section>
              <BilingualHeading
                as="h2"
                {...pair('teaching.s1Heading')}
                className="text-3xl font-bold text-slate-900 dark:text-white mt-12 mb-6"
              />
              <BilingualBlock
                {...pair('teaching.s1P1')}
                className="leading-relaxed text-slate-700 dark:text-slate-300"
              />
              <BilingualBlock
                {...pair('teaching.s1P2')}
                className="leading-relaxed text-slate-700 dark:text-slate-300 mt-4"
              />
              <BilingualBlock
                {...pair('teaching.s1P3')}
                className="leading-relaxed text-slate-700 dark:text-slate-300 mt-4"
              />
              <BilingualBlock
                {...pair('teaching.s1P4')}
                className="leading-relaxed text-slate-700 dark:text-slate-300 mt-4"
              />
            </section>

            <section>
              <BilingualHeading
                as="h2"
                {...pair('teaching.s2Heading')}
                className="text-3xl font-bold text-slate-900 dark:text-white mt-12 mb-6"
              />
              <BilingualBlock
                {...pair('teaching.s2P1')}
                className="leading-relaxed text-slate-700 dark:text-slate-300"
              />
            </section>

            <section>
              <BilingualHeading
                as="h2"
                {...pair('teaching.s3Heading')}
                className="text-3xl font-bold text-slate-900 dark:text-white mt-12 mb-6"
              />
              <BilingualBlock
                {...pair('teaching.s3P1')}
                className="leading-relaxed text-slate-700 dark:text-slate-300"
              />
              <BilingualBlock
                {...pair('teaching.s3P2')}
                className="leading-relaxed text-slate-700 dark:text-slate-300 mt-4"
              />
            </section>

            <section>
              <BilingualHeading
                as="h2"
                {...pair('teaching.s4Heading')}
                className="text-3xl font-bold text-slate-900 dark:text-white mt-12 mb-6"
              />
              <BilingualBlock
                {...pair('teaching.s4P1')}
                className="leading-relaxed text-slate-700 dark:text-slate-300"
              />
            </section>

            <section>
              <BilingualHeading
                as="h2"
                {...pair('teaching.s5Heading')}
                className="text-3xl font-bold text-slate-900 dark:text-white mt-12 mb-6"
              />
              <BilingualBlock
                {...pair('teaching.s5P1')}
                className="leading-relaxed text-slate-700 dark:text-slate-300"
              />
              <BilingualBlock
                {...pair('teaching.s5P2')}
                className="leading-relaxed text-slate-700 dark:text-slate-300 mt-4"
              />
              <BilingualBlock
                {...pair('teaching.s5P3')}
                className="leading-relaxed text-slate-700 dark:text-slate-300 mt-4"
              />
            </section>

            <section>
              <BilingualHeading
                as="h2"
                {...pair('teaching.s6Heading')}
                className="text-3xl font-bold text-slate-900 dark:text-white mt-12 mb-6"
              />
              <BilingualBlock
                {...pair('teaching.s6Intro')}
                className="leading-relaxed text-slate-700 dark:text-slate-300"
              />
              <ol className="space-y-4 my-6 list-decimal list-inside">
                <BilingualBlock
                  as="li"
                  {...pair('teaching.s6Item1')}
                  className="leading-relaxed text-slate-700 dark:text-slate-300"
                />
                <BilingualBlock
                  as="li"
                  {...pair('teaching.s6Item2')}
                  className="leading-relaxed text-slate-700 dark:text-slate-300"
                />
                <BilingualBlock
                  as="li"
                  {...pair('teaching.s6Item3')}
                  className="leading-relaxed text-slate-700 dark:text-slate-300"
                />
                <BilingualBlock
                  as="li"
                  {...pair('teaching.s6Item4')}
                  className="leading-relaxed text-slate-700 dark:text-slate-300"
                />
              </ol>
              <BilingualBlock
                {...pair('teaching.s6Outro')}
                className="leading-relaxed text-slate-700 dark:text-slate-300 mt-4"
              />
            </section>
          </div>
        </article>
      </div>

      <ScrollToTop />
    </div>
  );
}
