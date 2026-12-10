import { useLanguage } from './LanguageContext';
import { RichText } from './RichText';
import type { RichLinkMeta } from './types';

interface BilingualBlockProps {
  as?: 'p' | 'li' | 'blockquote' | 'div';
  en: string;
  zh: string;
  ja?: string;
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
  ja,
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
  if (mode === 'ja') {
    return (
      <Tag className={className}>
        <RichText text={ja ?? en} math={math} blockMath={blockMath} links={links} />
      </Tag>
    );
  }


  const primaryText = mode === 'en-ja' ? (ja ?? en) : zh;
  const secondaryText = mode === 'zh-ja' ? (ja ?? en) : en;
  const secondaryLang = mode === 'zh-ja' ? 'ja' : 'en';

  if (as === 'li') {
    return (
      <li className={className}>
        <RichText text={primaryText} math={math} blockMath={blockMath} links={links} />
        <div
          lang={secondaryLang}
          className={`mt-1.5 border-l-2 border-slate-200 pl-3 text-[0.88em] leading-relaxed text-slate-500 dark:border-slate-700 dark:text-slate-400 ${enClassName}`}
        >
          <RichText text={secondaryText} math={math} blockMath={blockMath} links={links} />
        </div>
      </li>
    );
  }

  if (as === 'blockquote') {
    return (
      <blockquote className={className}>
        <div>
          <RichText text={primaryText} math={math} blockMath={blockMath} links={links} />
        </div>
        <div
          lang={secondaryLang}
          className={`mt-2 text-[0.85em] not-italic leading-relaxed text-slate-500 dark:text-slate-400 ${enClassName}`}
        >
          <RichText text={secondaryText} math={math} blockMath={blockMath} links={links} />
        </div>
      </blockquote>
    );
  }

  return (
    <Tag className={className}>
      <span className="block">
        <RichText text={primaryText} math={math} blockMath={blockMath} links={links} />
      </span>
      <span
        lang={secondaryLang}
        className={`mt-1.5 block border-l-2 border-slate-200/90 pl-3.5 text-[0.88em] leading-relaxed text-slate-500 dark:border-slate-700/90 dark:text-slate-400 ${enClassName}`}
      >
        <RichText text={secondaryText} math={math} blockMath={blockMath} links={links} />
      </span>
    </Tag>
  );
}

interface BilingualHeadingProps {
  as: 'h1' | 'h2' | 'h3' | 'h4' | 'h5';
  id?: string;
  en: string;
  zh: string;
  ja?: string;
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
  ja,
  math,
  links,
  className = '',
  tocLevel,
}: BilingualHeadingProps) {
  const { mode } = useLanguage();
  const Tag = as;
  const primaryText = mode === 'en' ? en : mode === 'ja' || mode === 'en-ja' ? (ja ?? en) : zh;
  const secondaryText = mode === 'zh-ja' ? (ja ?? en) : en;
  const secondaryLang = mode === 'zh-ja' ? 'ja' : 'en';
  const tocTitle = stripTags(primaryText);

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
      {mode === 'en' || mode === 'zh' || mode === 'ja' ? (
        <RichText text={primaryText} math={math} links={links} />
      ) : (
        <>
          <span className="block">
            <RichText text={primaryText} math={math} links={links} />
          </span>
          <span
            lang={secondaryLang}
            className={`mt-1 block tracking-normal text-slate-400 dark:text-slate-400 ${subtitleSize}`}
          >
            <RichText text={secondaryText} math={math} links={links} />
          </span>
        </>
      )}
    </Tag>
  );
}

interface BilingualInlineProps {
  en: string;
  zh: string;
  ja?: string;
  className?: string;
}

export function BilingualInline({ en, zh, ja, className }: BilingualInlineProps) {
  const { mode } = useLanguage();
  if (mode === 'en') return <span className={className}>{en}</span>;
  if (mode === 'ja' || mode === 'en-ja') return <span className={className}>{ja ?? en}</span>;
  return <span className={className}>{zh}</span>;
}
