import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Button from '@/components/ui/Button';
import PortableText from '@/components/PortableText';
import { useArticle } from '@/lib/useArticles';
import { articleText, formatDate, joinNames, readingMinutes } from '@/lib/articleText';
import { setPageTitle, titleFor, useI18n } from '@/i18n/context';

function BackLink() {
  const { t } = useI18n();
  return (
    <Link to="/publications" className="inline-flex items-center min-h-11 font-mono text-[13px] font-bold text-accent hover:text-primary transition-colors">
      {t('publications.back')}
    </Link>
  );
}

/* Uses the phone's share sheet where there is one, otherwise copies the link */
function ShareButton({ title }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        /* closed the share sheet; any other failure falls through to copying the link */
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the address bar still has the link */
    }
  };

  return (
    <button type="button" onClick={share} className="pill" aria-live="polite">
      [{copied ? t('publications.copied') : t('publications.share')}]
    </button>
  );
}

function Status({ children, tone = 'text-muted', pulse = false }) {
  return (
    <p role="status" className={`font-mono text-[13px] ${tone} py-16 ${pulse ? 'animate-pulse' : ''}`}>
      {children}
    </p>
  );
}

function ArticleView({ slug }) {
  const { t, lang } = useI18n();
  const { pathname } = useLocation();
  const { article, status, retry } = useArticle(slug);

  /* The tab shows the article's own title once it has loaded */
  useEffect(() => {
    const own = status === 'ready' ? `${article.title} — IES JUST` : status === 'missing' ? t('meta.titles.notFound') : null;
    setPageTitle(pathname, own);
    document.title = titleFor(lang, pathname);
    return () => setPageTitle(pathname, null);
  }, [article, status, pathname, lang, t]);

  if (status !== 'ready') {
    return (
      <main className="flex min-h-screen flex-col pt-24">
        <section className="px-4 md:px-8 max-w-3xl mx-auto w-full py-12">
          <BackLink />
          {status === 'loading' && <Status pulse>{t('publications.loadingOne')}</Status>}
          {status === 'error' && (
            <div className="py-16">
              <p role="status" className="font-mono text-[13px] text-err mb-6">{t('publications.error')}</p>
              <Button size="sm" onClick={retry}>{t('publications.retry')}</Button>
            </div>
          )}
          {status === 'missing' && (
            <div className="py-16">
              <h1 className="page-title">
                <bdi>{t('publications.missingTitle')}<span className="cursor-blink font-mono">_</span></bdi>
              </h1>
              <p className="font-mono text-[14px] text-accent mt-4">{t('publications.missing')}</p>
            </div>
          )}
        </section>
      </main>
    );
  }

  const text = articleText(article);
  const minutes = readingMinutes(article.body);

  return (
    <main className="flex min-h-screen flex-col pt-24">
      <article className="px-4 md:px-8 max-w-3xl mx-auto w-full py-12">
        <BackLink />

        <header className="mt-8">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[12px]">
            <span className="text-accent border border-accent/40 px-2 py-1 uppercase">
              {t(`publications.kindNames.${article.kind}`)}
            </span>
            <span className="text-muted">{formatDate(article.date, t('events.dateLocale'))}</span>
            {minutes > 0 && <span className="text-muted">· {t('publications.minRead', { n: minutes })}</span>}
          </div>

          <h1 {...text} className="font-display text-primary text-[34px] md:text-[52px] leading-[1.08] mt-5">
            {article.title}
          </h1>

          {article.authors.length > 0 && (
            <p className="font-mono text-[13px] text-body mt-4">
              <span className="text-muted">{t('publications.byLabel')}</span>{' '}
              <span {...text}>{joinNames(article.authors, article.language)}</span>
            </p>
          )}

          {article.summary && (
            <p {...text} className="font-ui text-[17px] md:text-[19px] text-fg leading-[1.7] mt-6 border-s-2 border-accent/50 ps-5">
              {article.summary}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 mt-8">
            {article.pdfUrl && (
              <Button href={article.pdfUrl} size="sm" target="_blank" rel="noopener noreferrer">
                {t('publications.pdf')}
              </Button>
            )}
            {article.externalUrl && (
              <Button href={article.externalUrl} variant="secondary" size="sm" target="_blank" rel="noopener noreferrer">
                {t('publications.external')}
              </Button>
            )}
            <ShareButton title={article.title} />
          </div>
        </header>

        {article.coverLargeUrl && (
          <img
            src={article.coverLargeUrl}
            alt=""
            width="1400"
            height="788"
            decoding="async"
            className="w-full aspect-video object-cover border border-line mt-10"
          />
        )}

        {article.body.length > 0 && (
          <div {...text} className="mt-10">
            <PortableText blocks={article.body} />
          </div>
        )}

        <footer className="mt-12 pt-6 border-t border-accent/20 flex flex-wrap items-center justify-between gap-4">
          <BackLink />
          <ShareButton title={article.title} />
        </footer>
      </article>
    </main>
  );
}

export default function ArticlePage() {
  const { slug } = useParams();
  /* key: opening another article starts fresh instead of showing the last one while it loads */
  return <ArticleView key={slug} slug={slug} />;
}
