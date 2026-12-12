/* Small formatting helpers shared by the publications list and article pages. */

/** "A, B and C" in the given language */
export function joinNames(names, lang) {
  try {
    return new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(names);
  } catch {
    return names.join(', ');
  }
}

/** 'YYYY-MM-DD' as e.g. "Dec 12, 2026", never shifted by the visitor's time zone */
export function formatDate(date, locale) {
  return new Date(date).toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/**
 * lang and dir for text in the article's own language, so an Arabic article
 * reads right to left on the English site and the other way round.
 */
export function articleText(article) {
  return { lang: article.language, dir: article.language === 'ar' ? 'rtl' : 'ltr' };
}

/** Rough reading time of an article's body, in whole minutes (at least 1), or 0 when it has no text. */
export function readingMinutes(body) {
  let words = 0;
  for (const block of body) {
    const text = block._type === 'block' ? block.children.map((c) => c.text).join('') : block._type === 'code' ? block.code : '';
    words += text.split(/\s+/).filter(Boolean).length;
  }
  return words ? Math.max(1, Math.round(words / 200)) : 0;
}
