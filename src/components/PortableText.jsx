import { Fragment } from 'react';
import { Link } from 'react-router-dom';

/*
 * Draws an article's rich text (Sanity "Portable Text"), already cleaned up by
 * bodyFromBlocks() in src/lib/sanity.js: paragraphs, headings, quotes, nested
 * bullet and numbered lists, bold / italic / underline / strike / inline code,
 * links, pictures with captions, and code blocks. Written here rather than
 * pulled in as a package so the site keeps no Sanity dependency.
 */

const DECORATOR_TAGS = {
  strong: ({ children }) => <strong className="font-bold text-fg">{children}</strong>,
  em: ({ children }) => <em>{children}</em>,
  underline: ({ children }) => <span className="underline underline-offset-2">{children}</span>,
  'strike-through': ({ children }) => <s>{children}</s>,
  code: ({ children }) => (
    <code className="font-mono text-[0.88em] bg-card border border-line px-1.5 py-0.5 text-primary" dir="ltr">
      {children}
    </code>
  ),
};

function ArticleLink({ href, children }) {
  const className = 'text-accent underline underline-offset-2 decoration-accent/50 hover:text-primary hover:decoration-primary transition-colors';
  if (href.startsWith('/')) {
    return <Link to={href} className={className}>{children}</Link>;
  }
  const external = !href.startsWith('mailto:');
  return (
    <a href={href} className={className} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

/* Soft line breaks (Shift+Enter in the Studio) arrive as "\n" inside the text */
function withBreaks(text) {
  const lines = text.split('\n');
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </Fragment>
  ));
}

function Span({ span, links }) {
  let node = withBreaks(span.text);
  /* Decorators first (innermost), links last, so a bold link is one <a> around the bold text */
  for (const mark of span.marks) {
    const Tag = DECORATOR_TAGS[mark];
    if (Tag) node = <Tag>{node}</Tag>;
  }
  for (const mark of span.marks) {
    const href = links.get(mark);
    if (href) node = <ArticleLink href={href}>{node}</ArticleLink>;
  }
  return node;
}

function Spans({ block }) {
  const links = new Map(block.markDefs.map((m) => [m._key, m.href]));
  return block.children.map((span) => <Span key={span._key} span={span} links={links} />);
}

function CodeBlock({ code, language }) {
  return (
    <figure className="my-6 border border-accent/30 bg-card" dir="ltr">
      {language && (
        <figcaption className="font-mono text-[11px] uppercase text-accent border-b border-accent/20 px-4 py-1.5">
          {language}
        </figcaption>
      )}
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.65] text-fg">
        <code>{code}</code>
      </pre>
    </figure>
  );
}

/* Code pasted from a web page arrives as a paragraph that is all "code"-marked text with line breaks in it */
function pastedCode(block) {
  if (block.style !== 'normal' || block.listItem) return null;
  if (!block.children.every((c) => c.marks.includes('code'))) return null;
  const code = block.children.map((c) => c.text).join('');
  return code.includes('\n') ? code : null;
}

const BLOCK_CLASSES = {
  normal: 'font-ui text-[16px] md:text-[17px] leading-[1.8] text-body mb-5',
  h2: 'font-display text-primary text-[30px] md:text-[38px] leading-[1.15] mt-12 mb-4',
  h3: 'font-display text-accent text-[24px] md:text-[28px] leading-[1.2] mt-9 mb-3',
  h4: 'font-mono font-bold text-fg text-[14px] md:text-[15px] uppercase mt-7 mb-2',
  blockquote: 'font-ui text-[16px] md:text-[17px] leading-[1.8] text-fg italic border-s-2 border-primary ps-5 my-7',
};

const BLOCK_TAGS = { normal: 'p', h2: 'h2', h3: 'h3', h4: 'h4', blockquote: 'blockquote' };

function TextBlock({ block }) {
  const code = pastedCode(block);
  if (code) return <CodeBlock code={code} />;
  const Tag = BLOCK_TAGS[block.style];
  return (
    <Tag className={BLOCK_CLASSES[block.style]}>
      <Spans block={block} />
    </Tag>
  );
}

function Picture({ block }) {
  return (
    <figure className="my-8">
      <img
        src={block.url}
        alt={block.alt}
        width={block.width}
        height={block.height}
        loading="lazy"
        decoding="async"
        className="w-full h-auto border border-line bg-card"
      />
      {block.caption && (
        <figcaption className="font-mono text-[12px] text-muted mt-2 text-center">{block.caption}</figcaption>
      )}
    </figure>
  );
}

/*
 * Consecutive list items become one <ul>/<ol>; a deeper level nests inside the
 * item before it. Returns the list and the index of the first block after it.
 */
function collectList(blocks, start, level) {
  const kind = blocks[start].listItem;
  const items = [];
  let i = start;
  while (i < blocks.length && blocks[i]._type === 'block' && blocks[i].listItem) {
    const b = blocks[i];
    if (b.level < level || (b.level === level && b.listItem !== kind)) break;
    if (b.level === level) {
      items.push({ block: b, nested: [] });
      i += 1;
    } else {
      const [list, next] = collectList(blocks, i, b.level);
      if (!items.length) items.push({ block: null, nested: [] });
      items[items.length - 1].nested.push(list);
      i = next;
    }
  }
  return [{ key: blocks[start]._key, kind, items }, i];
}

function List({ list, nested = false }) {
  const Tag = list.kind === 'number' ? 'ol' : 'ul';
  return (
    <Tag
      className={`font-ui text-[16px] md:text-[17px] leading-[1.75] text-body ps-6 space-y-2 marker:text-primary ${
        list.kind === 'number' ? 'list-decimal' : 'list-disc'
      } ${nested ? 'mt-2' : 'mb-5'}`}
    >
      {list.items.map((item, i) => (
        <li key={item.block?._key ?? `${list.key}-${i}`} className="ps-1">
          {item.block && <Spans block={item.block} />}
          {item.nested.map((child) => (
            <List key={child.key} list={child} nested />
          ))}
        </li>
      ))}
    </Tag>
  );
}

export default function PortableText({ blocks }) {
  const out = [];
  let i = 0;
  while (i < blocks.length) {
    const block = blocks[i];
    if (block._type === 'block' && block.listItem) {
      const [list, next] = collectList(blocks, i, block.level);
      out.push(<List key={list.key} list={list} />);
      i = next;
      continue;
    }
    if (block._type === 'block') out.push(<TextBlock key={block._key} block={block} />);
    else if (block._type === 'image') out.push(<Picture key={block._key} block={block} />);
    else if (block._type === 'code') out.push(<CodeBlock key={block._key} code={block.code} language={block.language} />);
    i += 1;
  }
  return out;
}
