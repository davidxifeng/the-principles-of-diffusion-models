import { useLanguage } from './LanguageContext';
import { RichText } from './RichText';
import type { RichLinkMeta } from './types';

interface BilingualBlockProps {
  as?: 'p' | 'li' | 'blockquote' | 'div';
  en: string;
  zh: string;
  math?: string[];
  blockMath?: string[];
  links?: RichLinkMeta[];
  className?: string;
  enClassName?: string;
}

export function BilingualBlock({
  as = 'p',
  en,
  zh,
  math,
  blockMath,
  links,
  className = '',
  enClassName = '',
}: BilingualBlockProps) {
  const { mode } = useLanguage();
  const Tag = as;

  if (mode === 'en') {
    return (
      <Tag className={className}>
        <RichText text={en} math={math} blockMath={blockMath} links={links} />
      </Tag>
    );
  }

  if (mode === 'zh') {
    return (
      <Tag className={className}>
        <RichText text={zh} math={math} blockMath={blockMath} links={links} />
      </Tag>
    );
  }

  if (as === 'li') {
    return (
      <li className={className}>
        <RichText text={zh} math={math} blockMath={blockMath} links={links} />
        <div
          lang="en"
          className={`mt-1.5 border-l-2 border-slate-200 pl-3 text-[0.88em] leading-relaxed text-slate-500 dark:border-slate-700 dark:text-slate-400 ${enClassName}`}
        >
          <RichText text={en} math={math} blockMath={blockMath} links={links} />
        </div>
      </li>
    );
  }

  if (as === 'blockquote') {
    return (
      <blockquote className={className}>
        <div>
          <RichText text={zh} math={math} blockMath={blockMath} links={links} />
        </div>
        <div
          lang="en"
          className={`mt-2 text-[0.85em] not-italic leading-relaxed text-slate-500 dark:text-slate-400 ${enClassName}`}
        >
          <RichText text={en} math={math} blockMath={blockMath} links={links} />
        </div>
      </blockquote>
    );
  }

  return (
    <Tag className={className}>
      <span className="block">
        <RichText text={zh} math={math} blockMath={blockMath} links={links} />
      </span>
      <span
        lang="en"
        className={`mt-1.5 block border-l-2 border-slate-200/90 pl-3.5 text-[0.88em] leading-relaxed text-slate-500 dark:border-slate-700/90 dark:text-slate-400 ${enClassName}`}
      >
        <RichText text={en} math={math} blockMath={blockMath} links={links} />
      </span>
    </Tag>
  );
}

interface BilingualHeadingProps {
  as: 'h1' | 'h2' | 'h3' | 'h4' | 'h5';
  id?: string;
  en: string;
  zh: string;
  math?: string[];
  links?: RichLinkMeta[];
  className?: string;
  tocLevel?: number;
}

function stripTags(text: string): string {
  return text
    .replace(/<\/?(?:em|strong|code)>/g, '')
    .replace(/\{\{\/?(?:a|b?m)\d+\}\}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function BilingualHeading({
  as,
  id,
  en,
  zh,
  math,
  links,
  className = '',
  tocLevel,
}: BilingualHeadingProps) {
  const { mode } = useLanguage();
  const Tag = as;
  const tocTitle = mode === 'en' ? stripTags(en) : stripTags(zh);

  const subtitleSize =
    as === 'h1'
      ? 'text-lg sm:text-xl font-medium'
      : as === 'h2'
        ? 'text-base font-medium'
        : as === 'h3'
          ? 'text-sm font-medium'
          : 'text-xs font-medium';

  return (
    <Tag
      id={id}
      data-toc-title={tocLevel ? tocTitle : undefined}
      data-toc-level={tocLevel}
      className={className}
    >
      {mode === 'en' ? (
        <RichText text={en} math={math} links={links} />
      ) : mode === 'zh' ? (
        <RichText text={zh} math={math} links={links} />
      ) : (
        <>
          <span className="block">
            <RichText text={zh} math={math} links={links} />
          </span>
          <span
            lang="en"
            className={`mt-1 block tracking-normal text-slate-400 dark:text-slate-400 ${subtitleSize}`}
          >
            <RichText text={en} math={math} links={links} />
          </span>
        </>
      )}
    </Tag>
  );
}

interface BilingualInlineProps {
  en: string;
  zh: string;
  className?: string;
}

export function BilingualInline({ en, zh, className }: BilingualInlineProps) {
  const { mode } = useLanguage();
  if (mode === 'en') return <span className={className}>{en}</span>;
  return <span className={className}>{zh}</span>;
}
