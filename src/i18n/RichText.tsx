import React from 'react';
import { Link } from 'react-router-dom';
import { InlineMath, BlockMath } from 'react-katex';
import type { RichLinkMeta } from './types';

interface RichTextProps {
  text: string;
  math?: string[];
  blockMath?: string[];
  links?: RichLinkMeta[];
}

const TOKEN_RE =
  /(<em>[\s\S]*?<\/em>|<strong>[\s\S]*?<\/strong>|<code>[\s\S]*?<\/code>|\{\{a(\d+)\}\}[\s\S]*?\{\{\/a\2\}\}|\{\{bm(\d+)\}\}|\{\{m(\d+)\}\})/g;

function renderTokens(
  input: string,
  math: string[] | undefined,
  blockMath: string[] | undefined,
  links: RichLinkMeta[] | undefined,
  keyPrefix: string,
): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  const regex = new RegExp(TOKEN_RE.source, 'g');

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      out.push(input.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${partIdx++}`;

    if (token.startsWith('<em>') && token.endsWith('</em>')) {
      const inner = token.slice(4, -5);
      out.push(
        <em key={key}>{renderTokens(inner, math, blockMath, links, `${key}-em`)}</em>,
      );
    } else if (token.startsWith('<strong>') && token.endsWith('</strong>')) {
      const inner = token.slice(8, -9);
      out.push(
        <strong key={key}>
          {renderTokens(inner, math, blockMath, links, `${key}-st`)}
        </strong>,
      );
    } else if (token.startsWith('<code>') && token.endsWith('</code>')) {
      const inner = token.slice(6, -7);
      out.push(
        <code
          key={key}
          className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.9em] dark:bg-slate-800"
        >
          {inner}
        </code>,
      );
    } else if (match[2] !== undefined) {
      const linkIndex = Number(match[2]);
      const openTag = `{{a${linkIndex}}}`;
      const closeTag = `{{/a${linkIndex}}}`;
      const inner = token.slice(openTag.length, -closeTag.length);
      const meta = links?.[linkIndex];
      const children = renderTokens(inner, math, blockMath, links, `${key}-a`);

      if (meta?.internal) {
        out.push(
          <Link key={key} to={meta.href} className={meta.className}>
            {children}
          </Link>,
        );
      } else if (meta) {
        out.push(
          <a
            key={key}
            href={meta.href}
            target={meta.target}
            rel={meta.rel}
            className={meta.className}
          >
            {children}
          </a>,
        );
      } else {
        out.push(<React.Fragment key={key}>{children}</React.Fragment>);
      }
    } else if (match[3] !== undefined) {
      const bmIndex = Number(match[3]);
      const expr = blockMath?.[bmIndex];
      if (expr !== undefined) {
        out.push(<BlockMath key={key} math={expr} />);
      } else {
        out.push(token);
      }
    } else if (match[4] !== undefined) {
      const mathIndex = Number(match[4]);
      const expr = math?.[mathIndex];
      if (expr !== undefined) {
        out.push(<InlineMath key={key} math={expr} />);
      } else {
        out.push(token);
      }
    } else {
      out.push(token);
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    out.push(input.slice(lastIndex));
  }

  return out;
}

export function RichText({ text, math, blockMath, links }: RichTextProps) {
  return <>{renderTokens(text, math, blockMath, links, 'rt')}</>;
}
