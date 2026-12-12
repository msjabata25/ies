import { useCallback, useEffect, useState } from 'react';
import { bundledArticles, prepareArticles } from '@/data/articles';
import { createLiveContent } from './liveContent';
import { fetchArticle, fetchArticles, sanityConfigured } from './sanity';

export { ARTICLE_KINDS } from '@/data/articles';

/**
 * The list of research & articles for the /publications page:
 *   { articles, status: 'loading' | 'ready', failed }
 * Articles only come from Sanity (src/lib/sanity.js), newest first. `failed`
 * is true when Sanity is connected but couldn't be read and this browser has
 * no earlier copy, so the page can say so instead of "nothing published".
 */
const useLiveArticles = createLiveContent({
  name: 'articles',
  enabled: sanityConfigured,
  load: fetchArticles,
  bundled: bundledArticles,
  finish: (list) => prepareArticles(Array.isArray(list) ? list : []),
  storageKey: 'ies-articles-cache',
});

export function useArticles() {
  const { data, status, source } = useLiveArticles();
  return { articles: data, status, failed: sanityConfigured && source === 'bundled' };
}

/* Articles already opened during this visit, by slug. A "not found" isn't kept, so it's asked again next time. */
const opened = new Map();

function stateFor(slug) {
  if (!sanityConfigured) return { status: 'missing', article: null };
  if (opened.has(slug)) return { status: 'ready', article: opened.get(slug) };
  return { status: 'loading', article: null };
}

/**
 * One article with its full text, for /publications/:slug:
 *   { article, status: 'loading' | 'ready' | 'missing' | 'error', retry }
 * 'missing' means no published article has that link (a typo, or it was
 * unpublished); 'error' means Sanity couldn't be reached, and retry() tries again.
 * Give the component that uses it key={slug} so a new slug starts fresh.
 */
export function useArticle(slug) {
  const [state, setState] = useState(() => stateFor(slug));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!sanityConfigured || opened.has(slug)) return undefined;
    let alive = true;
    fetchArticle(slug).then(
      (article) => {
        if (article) opened.set(slug, article);
        if (alive) setState(article ? { status: 'ready', article } : { status: 'missing', article: null });
      },
      (err) => {
        console.warn('[articles] article not loaded:', err.message);
        if (alive) setState({ status: 'error', article: null });
      }
    );
    return () => {
      alive = false;
    };
  }, [slug, attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading', article: null });
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, retry };
}
