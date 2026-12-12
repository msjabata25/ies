import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ARTICLE_KINDS, useArticles } from '@/lib/useArticles';
import { CardSpotlight } from '@/components/ui/card-spotlight';
import { useI18n } from '@/i18n/context';
import { articleText, formatDate, joinNames } from '@/lib/articleText';

const KIND_FILTERS = ['All', ...ARTICLE_KINDS];

function ArticleCard({ article }) {
  const { t } = useI18n();
  const text = articleText(article);
  return (
    <Link
      to={`/publications/${encodeURIComponent(article.slug)}`}
      className="group block h-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
    >
      <CardSpotlight
        className="!p-6 h-full flex flex-col bg-card !border-primary/30 group-hover:!border-primary transition-colors"
        color="color-mix(in oklab, var(--color-primary) 5%, transparent)"
      >
        {article.coverUrl && (
          <img
            src={article.coverUrl}
            alt=""
            width="800"
            height="450"
            loading="lazy"
            decoding="async"
            className="relative w-full aspect-video object-cover mb-5 border border-line"
          />
        )}
        <div className="relative flex flex-wrap items-center gap-3 font-mono text-[12px] mb-3">
          <span className="text-accent border border-accent/40 px-2 py-1 uppercase">
            {t(`publications.kindNames.${article.kind}`)}
          </span>
          <span className="text-muted">{formatDate(article.date, t('events.dateLocale'))}</span>
        </div>
        <h2 {...text} className="relative font-display text-primary text-[26px] md:text-[30px] leading-[1.12] mb-2">
          {article.title}
        </h2>
        {article.authors.length > 0 && (
          <p {...text} className="relative font-mono text-[12px] text-muted mb-4">
            {joinNames(article.authors, article.language)}
          </p>
        )}
        <p {...text} className="relative font-ui text-[14px] text-body leading-[1.7] line-clamp-4 mb-5">
          {article.summary}
        </p>
        <span className="relative mt-auto font-mono text-[13px] font-bold text-accent group-hover:text-primary transition-colors border-t border-accent/20 pt-3">
          {t('publications.read')}
        </span>
      </CardSpotlight>
    </Link>
  );
}

export default function PublicationsPage() {
  const { t } = useI18n();
  const { articles, status, failed } = useArticles();
  const [kind, setKind] = useState('All');

  const shown = useMemo(() => (kind === 'All' ? articles : articles.filter((a) => a.kind === kind)), [articles, kind]);

  let content;
  if (status === 'loading') {
    content = (
      <p role="status" className="font-mono text-[13px] text-muted text-center py-16 animate-pulse">
        {t('publications.loading')}
      </p>
    );
  } else if (failed && articles.length === 0) {
    content = <p className="font-mono text-[13px] text-err text-center py-16">{t('publications.failed')}</p>;
  } else if (shown.length === 0) {
    content = (
      <p className="font-mono text-[13px] text-body text-center py-16">
        {t(articles.length ? 'publications.noMatches' : 'publications.empty')}
      </p>
    );
  } else {
    content = (
      <div className="grid gap-6 md:grid-cols-2">
        {shown.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col pt-24">
      <section className="px-4 md:px-14 max-w-7xl mx-auto w-full py-12">
        <div className="flex items-center gap-4 mb-3">
          <span aria-hidden="true" className="material-symbols-outlined text-primary text-3xl">article</span>
          <h1 className="page-title">
            <bdi>{t('publications.title')}<span className="cursor-blink font-mono">_</span></bdi>
          </h1>
          <div className="h-px bg-accent/30 flex-grow ms-4"></div>
        </div>
        <p className="font-mono text-[14px] text-accent ms-14">
          {status === 'loading' ? ' ' : t('publications.count', { count: articles.length })}
        </p>

        <div className="mt-8 mb-8 flex flex-wrap gap-2">
          {KIND_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setKind(f)}
              aria-pressed={kind === f}
              className={`pill ${kind === f ? 'pill-active' : ''}`}
            >
              [{t(`publications.kinds.${f}`)}]
            </button>
          ))}
        </div>

        {content}
      </section>
    </main>
  );
}
