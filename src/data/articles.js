/**
 * Research papers and articles by the chapter. They only come from Sanity
 * (src/lib/sanity.js); there is no built-in list, so without a Sanity project
 * the /publications page says nothing is published yet. Read them through
 * useArticles() / useArticle() (src/lib/useArticles.js).
 *
 * In the list, each item looks like:
 * {
 *   id: string,
 *   slug: string,          // the end of its link: /publications/<slug>
 *   title: string,
 *   kind: 'research' | 'article',
 *   language: 'en' | 'ar', // the language it's written in (sets text direction)
 *   authors: string[],
 *   date: string,          // 'YYYY-MM-DD'
 *   summary: string,
 *   coverUrl?: string,     // 16:9 card image
 * }
 *
 * A single article (useArticle) adds:
 * {
 *   coverLargeUrl?: string, // wider copy of the cover for the article page
 *   body: PortableTextBlock[], // rich text, drawn by src/components/PortableText.jsx
 *   pdfUrl?: string,
 *   externalUrl?: string,
 * }
 */
export const ARTICLE_KINDS = ['research', 'article'];

export const bundledArticles = [];

/** Newest first; ties by title so the order never jumps around. */
export function prepareArticles(list) {
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}
