/**
 * Events, research & articles, and home-page stats, read live from Sanity so
 * members can publish changes in Sanity Studio (the studio/ folder) without a
 * code change or a Netlify deploy. The team page stays on its Google Sheet
 * (src/lib/teamSheet.js).
 *
 * Set these environment variables (in .env.local, or Netlify's environment
 * variables) to connect a Sanity project. Without a project id the site keeps
 * using the built-in lists in src/data/, exactly as before:
 *
 *   VITE_SANITY_PROJECT_ID   the project id from sanity.io/manage
 *   VITE_SANITY_DATASET      the dataset name (optional, defaults to 'production')
 *
 * Neither value is a secret. The site reads published documents through
 * Sanity's public API CDN with plain fetch, so no token and no Sanity package
 * are needed here. The dataset must be public (the only kind the Free plan has)
 * and the site's domain must be listed under the project's CORS origins.
 * Sanity's CDN caches answers briefly, so a published change can take a minute
 * or so to show.
 *
 * Documents are turned into the same shapes as src/data/events.js,
 * src/data/articles.js and src/data/stats.js, so the components don't care
 * where the data came from. Anything that doesn't fit those shapes (an unknown
 * type, a link that isn't http(s) or mailto, an image off Sanity's CDN) is
 * dropped here, so the components can trust what they get.
 */
import { ARTICLE_KINDS } from '@/data/articles';
import { EVENT_TYPES } from '@/data/events';
import { STAT_KEYS } from '@/data/stats';

const PROJECT_ID = (import.meta.env.VITE_SANITY_PROJECT_ID ?? '').trim();
const DATASET = (import.meta.env.VITE_SANITY_DATASET ?? '').trim() || 'production';
const API_VERSION = 'v2025-02-19';
const FETCH_TIMEOUT_MS = 10000;

/* Project ids and dataset names are short lowercase slugs (letters, digits, hyphens); anything else is a typo, not a host to call. */
export const sanityConfigured = /^[a-z0-9-]+$/.test(PROJECT_ID) && /^[a-z0-9_-]+$/.test(DATASET);

if (PROJECT_ID && !sanityConfigured) {
  console.warn('[sanity] VITE_SANITY_PROJECT_ID or VITE_SANITY_DATASET looks wrong; using built-in content');
}

/**
 * Runs a GROQ query against the published documents (never drafts) and returns
 * its result. `params` fill $name placeholders in the query, so values from the
 * address bar are never pasted into the query text itself.
 */
async function query(groq, params = {}) {
  const url = new URL(`https://${PROJECT_ID}.apicdn.sanity.io/${API_VERSION}/data/query/${DATASET}`);
  url.searchParams.set('query', groq);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(`$${name}`, JSON.stringify(value));
  url.searchParams.set('perspective', 'published');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} from Sanity`);
    const body = await res.json();
    return body.result;
  } finally {
    clearTimeout(timer);
  }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

const unit = (n) => Number.isFinite(n) && n >= 0 && n <= 1;

/**
 * The part of an image to show: the crop editors set in the Studio, in pixels
 * of the original, or the whole image. Null when the size is unknown.
 */
function cropRect(image) {
  const W = image.dimensions?.width;
  const H = image.dimensions?.height;
  if (!(Number.isFinite(W) && Number.isFinite(H) && W > 0 && H > 0)) return null;
  const c = image.crop ?? {};
  const [l, t, r, b] = [c.left, c.top, c.right, c.bottom].map((v) => (unit(v) ? v : 0));
  const cropped = l + r < 1 && t + b < 1 && (l || t || r || b);
  return {
    W,
    H,
    cropped: Boolean(cropped),
    x: cropped ? Math.round(l * W) : 0,
    y: cropped ? Math.round(t * H) : 0,
    w: cropped ? Math.round((1 - l - r) * W) : W,
    h: cropped ? Math.round((1 - t - b) * H) : H,
  };
}

/**
 * Only Sanity's own image CDN. Honors the crop and focal point editors set in
 * the Studio, when the image has them. With a height, the picture is cut to
 * exactly width x height (cards and covers are 16:9); without one it keeps its
 * own shape and is only scaled down to the width.
 */
function imageUrl(image, { width = 800, height = 450 } = {}) {
  const url = image?.url;
  if (typeof url !== 'string' || !url.startsWith('https://cdn.sanity.io/')) return undefined;
  const params = new URLSearchParams({ w: String(width) });
  if (height) {
    params.set('h', String(height));
    params.set('fit', 'crop');
  } else {
    params.set('fit', 'max');
  }
  params.set('auto', 'format');
  const rect = cropRect(image);
  if (rect) {
    if (rect.cropped) params.set('rect', `${rect.x},${rect.y},${rect.w},${rect.h}`);
    const hs = image.hotspot;
    if (height && hs && unit(hs.x) && unit(hs.y) && rect.w > 0 && rect.h > 0) {
      const clamp = (v) => Math.min(1, Math.max(0, v)).toFixed(3);
      params.set('crop', 'focalpoint');
      params.set('fp-x', clamp((hs.x * rect.W - rect.x) / rect.w));
      params.set('fp-y', clamp((hs.y * rect.H - rect.y) / rect.h));
    }
  }
  return `${url}?${params.toString().replace(/%2C/g, ',')}`;
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function arabic(fields) {
  const entries = Object.entries(fields).filter(([, v]) => v);
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export function eventsFromDocs(docs) {
  if (!Array.isArray(docs)) throw new Error('unexpected events answer from Sanity');
  return docs
    .filter((d) => d && text(d.title) && DATE.test(d.date ?? '') && EVENT_TYPES.includes(d.type))
    .map((d) => ({
      id: d._id,
      title: text(d.title),
      date: d.date,
      endDate: DATE.test(d.endDate ?? '') && d.endDate >= d.date ? d.endDate : undefined,
      type: d.type,
      description: text(d.description),
      imageUrl: imageUrl(d.image),
      ar: arabic({ title: text(d.titleAr), description: text(d.descriptionAr) }),
    }));
}

/** Only the numbers the editors filled in; the rest keep their built-in values. */
export function statsFromDoc(doc) {
  const stats = {};
  for (const key of STAT_KEYS) {
    const value = doc?.[key];
    if (Number.isFinite(value) && value >= 0) stats[key] = Math.round(value);
  }
  return stats;
}

export async function fetchEvents() {
  return eventsFromDocs(
    await query('*[_type == "event"]{_id, title, titleAr, date, endDate, type, description, descriptionAr, "image": image{crop, hotspot, "url": asset->url, "dimensions": asset->metadata.dimensions}}')
  );
}

export async function fetchStats() {
  return statsFromDoc(await query('*[_id == "homeStats"][0]'));
}

/* ------------------------------------------------------------------
   Research & articles (studio/schemaTypes/article.js)
   ------------------------------------------------------------------ */

const ARTICLE_LANGS = ['en', 'ar'];
const BLOCK_STYLES = ['normal', 'h2', 'h3', 'h4', 'blockquote'];
const LIST_TYPES = ['bullet', 'number'];
const DECORATORS = ['strong', 'em', 'underline', 'strike-through', 'code'];
const BODY_IMAGE_WIDTH = 1400;

/** Links in an article may go to web pages, email addresses or pages of this site. */
export function safeHref(href) {
  if (typeof href !== 'string') return undefined;
  const value = href.trim();
  /* A path on this site; "//x" and "/\\x" would be read as another site's address, and so would a tab or newline after "/" */
  if (/^\/(?![/\\\s])/.test(value) || value === '/') return value;
  if (value.startsWith('/')) return undefined;
  try {
    const url = new URL(value);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** Only files on Sanity's own CDN (the PDF upload). */
function fileUrl(url) {
  return typeof url === 'string' && url.startsWith('https://cdn.sanity.io/files/') ? url : undefined;
}

const LIST_FIELDS =
  '_id, title, "slug": slug.current, kind, language, authors, date, summary, "cover": coverImage{crop, hotspot, "url": asset->url, "dimensions": asset->metadata.dimensions}';

function articleFromDoc(d) {
  const slug = text(d?.slug);
  if (!d || !slug || !text(d.title) || !DATE.test(d.date ?? '') || !ARTICLE_KINDS.includes(d.kind)) return null;
  return {
    id: d._id,
    slug,
    title: text(d.title),
    kind: d.kind,
    language: ARTICLE_LANGS.includes(d.language) ? d.language : 'en',
    authors: Array.isArray(d.authors) ? d.authors.map(text).filter(Boolean) : [],
    date: d.date,
    summary: text(d.summary),
    coverUrl: imageUrl(d.cover),
  };
}

export function articlesFromDocs(docs) {
  if (!Array.isArray(docs)) throw new Error('unexpected articles answer from Sanity');
  return docs.map(articleFromDoc).filter(Boolean);
}

function bodyBlock(b) {
  const markDefs = (Array.isArray(b.markDefs) ? b.markDefs : [])
    .filter((m) => m?._type === 'link' && typeof m._key === 'string')
    .map((m) => ({ _key: m._key, href: safeHref(m.href) }))
    .filter((m) => m.href);
  const linkKeys = new Set(markDefs.map((m) => m._key));
  const children = (Array.isArray(b.children) ? b.children : [])
    .filter((c) => c?._type === 'span' && typeof c.text === 'string')
    .map((c, i) => ({
      _key: typeof c._key === 'string' ? c._key : `s${i}`,
      text: c.text,
      marks: (Array.isArray(c.marks) ? c.marks : []).filter((m) => DECORATORS.includes(m) || linkKeys.has(m)),
    }));
  if (!children.some((c) => c.text)) return null;
  const listItem = LIST_TYPES.includes(b.listItem) ? b.listItem : undefined;
  return {
    _type: 'block',
    style: BLOCK_STYLES.includes(b.style) ? b.style : 'normal',
    listItem,
    level: listItem ? Math.min(Math.max(Math.round(Number(b.level) || 1), 1), 6) : undefined,
    markDefs,
    children,
  };
}

function bodyImage(b) {
  const url = imageUrl(b, { width: BODY_IMAGE_WIDTH, height: null });
  if (!url) return null;
  const rect = cropRect(b);
  const width = rect ? Math.min(rect.w, BODY_IMAGE_WIDTH) : undefined;
  return {
    _type: 'image',
    url,
    width,
    height: rect && width ? Math.round((width * rect.h) / rect.w) : undefined,
    alt: text(b.alt),
    caption: text(b.caption),
  };
}

function bodyCode(b) {
  const code = typeof b.code === 'string' ? b.code.replace(/\s+$/, '') : '';
  return code ? { _type: 'code', language: text(b.language), code } : null;
}

/** The article's rich text, cut down to what PortableText.jsx knows how to draw. */
export function bodyFromBlocks(blocks) {
  if (!Array.isArray(blocks)) return [];
  return blocks
    .map((b, i) => {
      const mapped =
        b?._type === 'block' ? bodyBlock(b) : b?._type === 'image' ? bodyImage(b) : b?._type === 'code' ? bodyCode(b) : null;
      return mapped && { ...mapped, _key: typeof b._key === 'string' ? b._key : `b${i}` };
    })
    .filter(Boolean);
}

export function fullArticleFromDoc(d) {
  const base = articleFromDoc(d);
  if (!base) return null;
  const external = safeHref(d.externalUrl);
  return {
    ...base,
    coverLargeUrl: imageUrl(d.cover, { width: 1400, height: 788 }),
    body: bodyFromBlocks(d.body),
    pdfUrl: fileUrl(d.pdfUrl),
    externalUrl: external && /^https?:/.test(external) ? external : undefined,
  };
}

export async function fetchArticles() {
  return articlesFromDocs(await query(`*[_type == "article" && defined(slug.current)] | order(date desc){${LIST_FIELDS}}`));
}

/** One article by the end of its link, or null when there is no published article with it. */
export async function fetchArticle(slug) {
  const doc = await query(
    `*[_type == "article" && slug.current == $slug][0]{${LIST_FIELDS}, body[]{..., _type == "image" => {"url": asset->url, "dimensions": asset->metadata.dimensions}}, "pdfUrl": pdf.asset->url, externalUrl}`,
    { slug }
  );
  return doc ? fullArticleFromDoc(doc) : null;
}
