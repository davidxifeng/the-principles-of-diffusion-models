export type LanguageMode = 'zh' | 'bilingual' | 'en' | 'ja' | 'en-ja' | 'zh-ja';

export interface RichLinkMeta {
  href: string;
  target?: string;
  rel?: string;
  className?: string;
  internal?: boolean;
}

export interface RichPayload {
  math?: string[];
  blockMath?: string[];
  links?: RichLinkMeta[];
}

export type BlogNode =
  | {
      type: 'heading';
      id: string;
      level: 1 | 2 | 3 | 4 | 5;
      anchorId: string;
      className: string;
      math?: string[];
      blockMath?: string[];
      links?: RichLinkMeta[];
    }
  | {
      type: 'paragraph';
      id: string;
      className: string;
      math?: string[];
      blockMath?: string[];
      links?: RichLinkMeta[];
    }
  | {
      type: 'blockquote';
      id: string;
      className: string;
      math?: string[];
      blockMath?: string[];
      links?: RichLinkMeta[];
    }
  | {
      type: 'blockMath';
      math: string;
      wrapperClassName?: string;
    }
  | {
      type: 'image';
      src: string;
      altId: string;
      wrapperClassName?: string;
      imgClassName?: string;
    }
  | {
      type: 'interactive';
      panelId: string;
      titleId: string;
      src: string;
      height: number | string;
    }
  | {
      type: 'list';
      ordered: boolean;
      className: string;
      items: Array<
        | {
            type: 'li';
            id: string;
            className: string;
            math?: string[];
            blockMath?: string[];
            links?: RichLinkMeta[];
          }
        | {
            type: 'image';
            src: string;
            altId: string;
            wrapperClassName?: string;
            imgClassName?: string;
          }
      >;
    }
  | {
      type: 'callout';
      className: string;
      children: BlogNode[];
    }
  | {
      type: 'section';
      children: BlogNode[];
    };
