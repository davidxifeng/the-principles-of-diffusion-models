import { useEffect, useState, type MouseEvent } from 'react';
import { ArrowLeft, ExternalLink, FileText, Link2, List } from 'lucide-react';
import { Link } from 'react-router-dom';
import 'katex/dist/katex.min.css';
import { BlockMath } from 'react-katex';
import ScrollToTop from '../components/ScrollToTop';
import DarkModeToggle from '../components/DarkModeToggle';
import { useLanguage } from '../i18n/LanguageContext';
import { BilingualBlock, BilingualHeading } from '../i18n/Bilingual';
import { RichText } from '../i18n/RichText';
import type { BlogNode, LanguageMode } from '../i18n/types';
import blogStructureRaw from '../i18n/locales/blog.structure.json';
import blogEnRaw from '../i18n/locales/blog.en.json';
import blogZhRaw from '../i18n/locales/blog.zh.json';
import blogJaRaw from '../i18n/locales/blog.ja.json';

const blogStructure = blogStructureRaw as BlogNode[];
const blogEn = blogEnRaw as Record<string, string>;
const blogZh = blogZhRaw as Record<string, string>;
const blogJa = blogJaRaw as Record<string, string>;

const officialBlogpostUrl =
  'https://iclr-blogposts.github.io/2026/blog/2026/tracing-principles-behind-modern-diffusion-models/';

const iclrBibTeX = String.raw`@inproceedings{lai2026tracingtheprinciples,
  author = {Lai, Chieh-Hsin and Song, Yang and Kim, Dongjun and Mitsufuji, Yuki and Ermon, Stefano},
  title = {Tracing the Principles Behind Modern Diffusion Models},
  abstract = {Diffusion models can feel like a jungle of acronyms, but the core idea is simple: start from noise and gradually move a cloud of samples until it looks like real data. This post gives an intuition-first tour showing that DDPMs, score-based models, and flow matching are the same recipe with different prediction targets, all rooted in the change-of-variable rule from calculus and powered by one shared “conditional trick” that turns learning into supervised regression. Finally, we zoom out to the speed problem and show how flow map models aim to replace many tiny denoising steps with a few big, accurate jumps toward real-time generation.},
  booktitle = {ICLR Blogposts 2026},
  year = {2026},
  date = {April 27, 2026},
  note = {https://iclr-blogposts.github.io/2026/blog/2026/tracing-principles-behind-modern-diffusion-models/},
  url  = {https://iclr-blogposts.github.io/2026/blog/2026/tracing-principles-behind-modern-diffusion-models/}
}`;

const IMAGE_FALLBACK_SVG =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="400"%3E%3Crect width="800" height="400" fill="%23f1f5f9"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="18" fill="%2364748b"%3EPlaceholder: Add your image to /public/assets/%3C/text%3E%3C/svg%3E';

function resolveAssetUrl(src: string): string {
  if (src.startsWith('/')) {
    const base = import.meta.env.BASE_URL || '/';
    return `${base.replace(/\/$/, '')}${src}`;
  }
  return src;
}

type TocItem = {
  id: string;
  title: string;
  level: number;
  kind: 'heading' | 'interactive';
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

function getBlogAnchorHref(id: string) {
  return `#/blog?panel=${encodeURIComponent(id)}`;
}

function getCurrentBlogAnchor() {
  if (typeof window === 'undefined') return '';

  const hash = window.location.hash;
  const queryIndex = hash.indexOf('?');

  if (queryIndex !== -1) {
    const params = new URLSearchParams(hash.slice(queryIndex + 1));
    const panel = params.get('panel');
    if (panel) return panel;
  }

  const legacyMarker = '#/blog#';
  const legacyIndex = hash.indexOf(legacyMarker);

  if (legacyIndex !== -1) {
    return decodeURIComponent(hash.slice(legacyIndex + legacyMarker.length));
  }

  return '';
}

function scrollToBlogAnchor(id: string, behavior: ScrollBehavior = 'smooth') {
  const element = document.getElementById(id);
  if (!element) return;
  element.scrollIntoView({ behavior, block: 'start' });
}

function updateBlogAnchor(id: string, behavior: ScrollBehavior = 'smooth') {
  if (typeof window !== 'undefined') {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}${getBlogAnchorHref(id)}`,
    );
  }
  scrollToBlogAnchor(id, behavior);
}

function handleBlogAnchorClick(
  event: MouseEvent<HTMLAnchorElement>,
  id: string,
) {
  event.preventDefault();
  updateBlogAnchor(id);
}

function useBlogToc(mode: LanguageMode) {
  const [tocItems, setTocItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const collectTocItems = () => {
      const article = document.querySelector<HTMLElement>(
        'article[data-blog-post="true"]',
      );

      if (!article) return;

      const usedIds = new Set<string>();
      const elements = Array.from(
        article.querySelectorAll<HTMLElement>(
          'h2, h3, h4, h5, [data-toc-title]',
        ),
      );

      const seenEls = new Set<HTMLElement>();
      const nextItems: TocItem[] = [];

      elements.forEach((element) => {
        if (seenEls.has(element)) return;
        seenEls.add(element);

        const title = (element.dataset.tocTitle || element.textContent || '')
          .replace(/\s+/g, ' ')
          .trim();

        if (!title) return;

        const tagName = element.tagName.toLowerCase();
        const level =
          Number(element.dataset.tocLevel) ||
          (tagName === 'h2'
            ? 2
            : tagName === 'h3'
              ? 3
              : tagName === 'h4'
                ? 4
                : 5);

        const baseId = element.id || slugify(title) || `sec-${nextItems.length + 1}`;
        let id = baseId;
        let suffix = 2;

        while (
          usedIds.has(id) ||
          (document.getElementById(id) &&
            document.getElementById(id) !== element)
        ) {
          id = `${baseId}-${suffix}`;
          suffix += 1;
        }

        element.id = id;
        element.classList.add('scroll-mt-24');
        usedIds.add(id);

        nextItems.push({
          id,
          title,
          level,
          kind: element.dataset.tocKind === 'interactive' ? 'interactive' : 'heading',
        });
      });

      setTocItems(nextItems);
      setActiveId((current) => current || nextItems[0]?.id || '');
    };

    const timeout = window.setTimeout(() => {
      collectTocItems();

      const anchorId = getCurrentBlogAnchor();
      if (anchorId) {
        window.setTimeout(() => scrollToBlogAnchor(anchorId, 'auto'), 100);
      }
    }, 0);

    const handleHashChange = () => {
      const anchorId = getCurrentBlogAnchor();
      if (anchorId) {
        window.setTimeout(() => scrollToBlogAnchor(anchorId), 0);
      }
    };

    window.addEventListener('hashchange', handleHashChange);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [mode]);

  useEffect(() => {
    if (tocItems.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              Math.abs(a.boundingClientRect.top) -
              Math.abs(b.boundingClientRect.top),
          );

        const firstVisible = visibleEntries[0];

        if (firstVisible?.target instanceof HTMLElement) {
          setActiveId(firstVisible.target.id);
        }
      },
      {
        rootMargin: '-18% 0px -70% 0px',
        threshold: 0.01,
      },
    );

    tocItems.forEach((item) => {
      const element = document.getElementById(item.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [tocItems]);

  return { tocItems, activeId };
}

function BlogTableOfContents({
  items,
  activeId,
}: {
  items: TocItem[];
  activeId: string;
}) {
  const { t } = useLanguage();

  if (items.length === 0) return null;

  return (
    <aside className="hidden xl:block">
      <nav className="sticky top-8 max-h-[calc(100vh-4rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white/85 p-4 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/80">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <List className="h-4 w-4" />
          {t('blog.tocTitle')}
        </div>

        <div className="space-y-1">
          {items.map((item) => {
            const isActive = item.id === activeId;
            const indentClass =
              item.level === 2
                ? 'pl-2 font-semibold'
                : item.level === 3
                  ? 'pl-5'
                  : item.level === 4
                    ? 'pl-8 text-xs'
                    : 'pl-10 text-xs';

            return (
              <a
                key={item.id}
                href={getBlogAnchorHref(item.id)}
                onClick={(event) => handleBlogAnchorClick(event, item.id)}
                className={[
                  'block rounded-lg py-1.5 pr-2 text-sm leading-snug transition-colors',
                  indentClass,
                  isActive
                    ? 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-300'
                    : item.kind === 'interactive'
                      ? 'text-orange-500/90 hover:bg-orange-50/70 hover:text-orange-600 dark:text-orange-300/90 dark:hover:bg-slate-800 dark:hover:text-orange-200'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
                ].join(' ')}
              >
                {item.kind === 'interactive' ? `◆ ${item.title}` : item.title}
              </a>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}

function InteractivePanel({
  id,
  enTitle,
  zhTitle,
  src,
  height,
}: {
  id: string;
  enTitle: string;
  zhTitle: string;
  src: string;
  height: number | string;
}) {
  const { t, mode, uiLocale } = useLanguage();
  const displayTitle = mode === 'en' ? enTitle : zhTitle;

  // Keep iframe src stable across live toggles (postMessage switches language without reload)
  const [initialLocale] = useState(uiLocale);
  const iframeSrc = `${resolveAssetUrl(src)}?lang=${initialLocale}`;

  return (
    <div
      id={id}
      data-toc-title={displayTitle}
      data-toc-level="4"
      data-toc-kind="interactive"
      className="not-prose my-6 scroll-mt-24 overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3 border-b border-orange-100 bg-orange-50/70 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/70 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-xs font-bold uppercase tracking-wide text-orange-600 dark:text-orange-300">
            {t('blog.interactiveLabel')}
          </div>
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {displayTitle}
            {mode === 'bilingual' && enTitle !== zhTitle && (
              <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
                ({enTitle})
              </span>
            )}
          </div>
        </div>

        <a
          href={getBlogAnchorHref(id)}
          onClick={(event) => handleBlogAnchorClick(event, id)}
          className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-orange-600 shadow-sm transition hover:border-orange-300 hover:text-orange-700 dark:border-slate-600 dark:bg-slate-900 dark:text-orange-300 dark:hover:border-slate-500 dark:hover:text-orange-200"
          aria-label={t('blog.directLinkAria', { title: displayTitle })}
        >
          <Link2 className="h-3.5 w-3.5" />
          {t('blog.directLink')}
        </a>
      </div>

      <iframe
        src={iframeSrc}
        style={{ width: '100%', border: 'none', borderRadius: '3px' }}
        height={height}
        loading="lazy"
        title={displayTitle}
        onLoad={(ev) => {
          try {
            ev.currentTarget.contentWindow?.postMessage(
              { type: 'site-lang-change', lang: uiLocale, mode },
              '*',
            );
          } catch {
            // ignore
          }
        }}
      />
    </div>
  );
}

function OfficialBlogpostCitation() {
  const { t } = useLanguage();

  return (
    <div className="not-prose mt-6 mb-8 overflow-hidden rounded-2xl border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-amber-50 shadow-sm dark:border-orange-900/60 dark:from-orange-950/20 dark:via-slate-900 dark:to-amber-950/20">
      <div className="border-b border-orange-100 px-5 py-4 dark:border-orange-900/50 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-orange-700 dark:bg-orange-900/50 dark:text-orange-200">
              <FileText className="h-3.5 w-3.5" />
              {t('blog.citationBadge')}
            </div>

            <p className="text-base leading-relaxed text-slate-700 dark:text-slate-200">
              <RichText text={t('blog.citationText')} />
            </p>
          </div>

          <a
            href={officialBlogpostUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            aria-label={t('blog.readOfficialPostAria')}
          >
            {t('blog.readOfficialPost')}
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      <div className="px-5 py-4 sm:px-6">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {t('blog.bibtexLabel')}
          </p>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {t('blog.bibtexTrack')}
          </span>
        </div>

        <pre className="max-h-[28rem] overflow-x-auto rounded-xl border border-slate-200 bg-white/90 p-4 text-xs leading-relaxed text-slate-800 shadow-inner dark:border-slate-700 dark:bg-slate-950/80 dark:text-slate-200 whitespace-pre-wrap break-words">
          <code>{iclrBibTeX}</code>
        </pre>
      </div>
    </div>
  );
}

function blogPair(id: string) {
  const en = blogEn[id] ?? id;
  const zh = blogZh[id] ?? en;
  const ja = blogJa[id] ?? en;
  return { en, zh, ja };
}

function renderBlogNodes(nodes: BlogNode[], prefix: string, mode: LanguageMode): JSX.Element[] {
  return nodes.map((node, index) => {
    const key = `${prefix}-${index}`;

    switch (node.type) {
      case 'section':
        return <section key={key}>{renderBlogNodes(node.children, key, mode)}</section>;

      case 'callout':
        return (
          <div key={key} className={node.className}>
            {renderBlogNodes(node.children, key, mode)}
          </div>
        );

      case 'heading': {
        const tag = `h${node.level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5';
        return (
          <BilingualHeading
            key={key}
            as={tag}
            id={node.anchorId}
            tocLevel={node.level >= 2 ? node.level : undefined}
            {...blogPair(node.id)}
            math={node.math}
            links={node.links}
            className={node.className}
          />
        );
      }

      case 'paragraph':
        return (
          <BilingualBlock
            key={key}
            as="p"
            {...blogPair(node.id)}
            math={node.math}
            blockMath={node.blockMath}
            links={node.links}
            className={node.className}
          />
        );

      case 'blockquote':
        return (
          <BilingualBlock
            key={key}
            as="blockquote"
            {...blogPair(node.id)}
            math={node.math}
            blockMath={node.blockMath}
            links={node.links}
            className={node.className}
          />
        );

      case 'blockMath':
        if (node.wrapperClassName) {
          return (
            <div key={key} className={node.wrapperClassName}>
              <BlockMath math={node.math} />
            </div>
          );
        }
        return <BlockMath key={key} math={node.math} />;

      case 'image': {
        const altPair = blogPair(node.altId);
        const alt = mode === 'en' ? altPair.en : altPair.zh;
        const imgEl = (
          <img
            src={resolveAssetUrl(node.src)}
            alt={alt}
            className={node.imgClassName || 'block w-full h-auto'}
            onError={(e) => {
              e.currentTarget.src = IMAGE_FALLBACK_SVG;
            }}
          />
        );
        return node.wrapperClassName ? (
          <div key={key} className={node.wrapperClassName}>
            {imgEl}
          </div>
        ) : (
          <div key={key}>{imgEl}</div>
        );
      }

      case 'interactive': {
        const titlePair = blogPair(node.titleId);
        return (
          <InteractivePanel
            key={key}
            id={node.panelId}
            enTitle={titlePair.en}
            zhTitle={titlePair.zh}
            src={node.src}
            height={node.height}
          />
        );
      }

      case 'list': {
        const ListTag = node.ordered ? 'ol' : 'ul';
        return (
          <ListTag key={key} className={node.className}>
            {node.items.map((item, idx) => {
              const itemKey = `${key}-item-${idx}`;
              if (item.type === 'image') {
                const altPair = blogPair(item.altId);
                const alt = mode === 'en' ? altPair.en : altPair.zh;
                return (
                  <div key={itemKey} className={item.wrapperClassName || 'mb-3'}>
                    <img
                      src={resolveAssetUrl(item.src)}
                      alt={alt}
                      className={item.imgClassName || 'block w-full h-auto'}
                      onError={(e) => {
                        e.currentTarget.src = IMAGE_FALLBACK_SVG;
                      }}
                    />
                  </div>
                );
              }
              return (
                <BilingualBlock
                  key={itemKey}
                  as="li"
                  {...blogPair(item.id)}
                  math={item.math}
                  blockMath={item.blockMath}
                  links={item.links}
                  className={item.className}
                />
              );
            })}
          </ListTag>
        );
      }
    }
  });
}

export default function BlogPost() {
  const { t, mode } = useLanguage();
  const { tocItems, activeId } = useBlogToc(mode);
  const badge = blogPair('blog.badge');
  const title = blogPair('blog.title');
  const lead = blogPair('blog.lead');
  const date = blogPair('blog.date');

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">
      <DarkModeToggle />
      <div className="mx-auto max-w-7xl px-4 pt-20 pb-8 sm:px-6 sm:pt-12 lg:px-8">
        <Link
          to="/"
          onClick={() => sessionStorage.setItem('scrollToTab', 'blog')}
          className="inline-flex items-center gap-2 text-orange-400 hover:text-orange-500 dark:text-orange-300 dark:hover:text-orange-400 mb-8 transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          {t('common.backToHome')}
        </Link>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-[17rem_minmax(0,1fr)]">
          <BlogTableOfContents items={tocItems} activeId={activeId} />

          <article
            data-blog-post="true"
            className="prose prose-lg prose-slate max-w-4xl min-w-0 xl:col-start-2"
          >
            <header className="mb-12 pb-8 border-b border-slate-200 dark:border-slate-700">
              <div className="mb-8">
                <span
                  className="inline-flex items-center gap-3 px-6 py-3 rounded-full text-base font-bold tracking-wide shadow-lg"
                  style={{
                    background:
                      'linear-gradient(135deg, #d4a017 0%, #f5d442 40%, #ffe066 55%, #f5d442 70%, #b8860b 100%)',
                    color: '#4a2800',
                    boxShadow:
                      '0 4px 16px rgba(180, 130, 20, 0.35), inset 0 1px 2px rgba(255, 255, 255, 0.4)',
                    border: '1px solid rgba(180, 130, 20, 0.3)',
                    textShadow: '0 1px 0 rgba(255, 255, 255, 0.3)',
                  }}
                >
                  <svg
                    className="w-6 h-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path
                      d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"
                      fill="currentColor"
                      opacity="0.3"
                    />
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" />
                  </svg>
                  {mode === 'en' ? badge.en : badge.zh}
                </span>
              </div>

              <BilingualHeading
                as="h1"
                {...title}
                className="text-4xl font-bold text-slate-900 dark:text-white mb-4 leading-tight"
              />

              <OfficialBlogpostCitation />

              <BilingualBlock
                {...lead}
                className="mt-8 text-xl text-slate-600 dark:text-slate-300 leading-relaxed"
              />

              <div className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                <p>{mode === 'en' ? date.en : date.zh}</p>
              </div>
            </header>

            <div className="space-y-8">
              {renderBlogNodes(blogStructure, 'root', mode)}
            </div>
          </article>
        </div>

        <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-700">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-orange-400 hover:text-orange-500 transition-colors font-medium"
          >
            <ArrowLeft className="w-5 h-5" />
            {t('common.backToHome')}
          </Link>
        </div>
      </div>

      <ScrollToTop />
    </div>
  );
}
