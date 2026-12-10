import { ArrowLeft, ExternalLink, Github, PlayCircle, Code2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import DarkModeToggle from '../components/DarkModeToggle';
import { useLanguage } from '../i18n/LanguageContext';
import { BilingualBlock, BilingualHeading } from '../i18n/Bilingual';

const githubRepoUrl =
  'https://github.com/the-principles-of-diffusion-models/codes-demos/';

type CodeNotebook = {
  partKey: string;
  titleKey: string;
  descKey: string;
  githubUrl: string;
  colabUrl: string;
  statusKey?: string;
};

const notebooks: CodeNotebook[] = [
  {
    partKey: 'codes.nb1Part',
    titleKey: 'codes.nb1Title',
    descKey: 'codes.nb1Desc',
    githubUrl:
      'https://github.com/the-principles-of-diffusion-models/codes-demos/blob/main/Part-B/diffusion_tutorial.ipynb',
    colabUrl:
      'https://colab.research.google.com/github/the-principles-of-diffusion-models/codes-demos/blob/main/Part-B/diffusion_tutorial.ipynb',
    statusKey: 'codes.statusNew',
  },
  {
    partKey: 'codes.nb2Part',
    titleKey: 'codes.nb2Title',
    descKey: 'codes.nb2Desc',
    githubUrl:
      'https://github.com/the-principles-of-diffusion-models/codes-demos/blob/main/Part-B/rectified_flow_tutorial.ipynb',
    colabUrl:
      'https://colab.research.google.com/github/the-principles-of-diffusion-models/codes-demos/blob/main/Part-B/rectified_flow_tutorial.ipynb',
    statusKey: 'codes.statusNew',
  },
  {
    partKey: 'codes.nb3Part',
    titleKey: 'codes.nb3Title',
    descKey: 'codes.nb3Desc',
    githubUrl:
      'https://github.com/the-principles-of-diffusion-models/codes-demos/blob/main/Part-D/flow_map_tutorial.ipynb',
    colabUrl:
      'https://colab.research.google.com/github/the-principles-of-diffusion-models/codes-demos/blob/main/Part-D/flow_map_tutorial.ipynb',
    statusKey: 'codes.statusAvailable',
  },
];

export default function Codes() {
  const { t, pair } = useLanguage();

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">
      <DarkModeToggle />

      <div className="mx-auto max-w-5xl px-4 pt-20 pb-8 sm:px-6 sm:pt-12 lg:px-8">
        <Link
          to="/"
          onClick={() => sessionStorage.setItem('scrollToTab', 'codes')}
          className="mb-8 inline-flex items-center gap-2 font-medium text-orange-400 transition-colors hover:text-orange-500 dark:text-orange-300 dark:hover:text-orange-400"
        >
          <ArrowLeft className="h-5 w-5" />
          {t('common.backToHome')}
        </Link>

        <header className="mb-10 border-b border-slate-200 pb-8 dark:border-slate-700">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-orange-100 px-4 py-2 text-sm font-semibold text-orange-700 dark:bg-orange-900/40 dark:text-orange-200">
            <Code2 className="h-4 w-4" />
            {t('codes.badge')}
          </div>

          <BilingualHeading
            as="h1"
            {...pair('codes.title')}
            className="text-4xl font-bold leading-tight text-slate-900 dark:text-white"
          />

          <BilingualBlock
            {...pair('codes.intro')}
            className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-600 dark:text-slate-300"
          />

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <Github className="h-4 w-4" />
              {t('codes.officialRepo')}
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </header>

        <section>
          <BilingualHeading
            as="h2"
            {...pair('codes.availableTitle')}
            className="mb-5 text-2xl font-bold text-slate-900 dark:text-white"
          />

          <div className="grid gap-5">
            {notebooks.map((notebook) => (
              <article
                key={notebook.githubUrl}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-800"
              >
                <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700 dark:bg-orange-900/40 dark:text-orange-200">
                        {t(notebook.partKey)}
                      </span>

                      {notebook.statusKey && (
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          {t(notebook.statusKey)}
                        </span>
                      )}
                    </div>

                    <BilingualHeading
                      as="h3"
                      {...pair(notebook.titleKey)}
                      className="text-xl font-bold text-slate-900 dark:text-white"
                    />

                    <BilingualBlock
                      {...pair(notebook.descKey)}
                      className="mt-2 max-w-2xl leading-relaxed text-slate-600 dark:text-slate-300"
                    />
                  </div>

                  <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
                    <a
                      href={notebook.colabUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-400 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-500"
                    >
                      <PlayCircle className="h-4 w-4" />
                      {t('codes.openColab')}
                    </a>

                    <a
                      href={notebook.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Github className="h-4 w-4" />
                      {t('codes.viewGithub')}
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 dark:border-slate-700 dark:bg-slate-800/50">
          <BilingualHeading
            as="h2"
            {...pair('codes.comingSoonTitle')}
            className="text-xl font-bold text-slate-900 dark:text-white"
          />

          <BilingualBlock
            {...pair('codes.comingSoonDesc')}
            className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300"
          />
        </section>
      </div>
    </div>
  );
}
