/**
 * Events and home-page stats, read live from Sanity so members can publish
 * changes in Sanity Studio (the studio/ folder) without a code change or a
 * Netlify deploy. The team page stays on its Google Sheet (src/lib/teamSheet.js).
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
 * Documents are turned into the same shapes as src/data/events.js and
 * src/data/stats.js, so the components don't care where the data came from.
 */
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

/** Runs a GROQ query against the published documents and returns its result. */
async function query(groq) {
  const url = new URL(`https://${PROJECT_ID}.apicdn.sanity.io/${API_VERSION}/data/query/${DATASET}`);
  url.searchParams.set('query', groq);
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
 * Only Sanity's own image CDN, cut to the cards' 16:9 shape. Honors the crop
 * and focal point editors set in the Studio, when the image has them.
 */
function imageUrl(image) {
  const url = image?.url;
  if (typeof url !== 'string' || !url.startsWith('https://cdn.sanity.io/')) return undefined;
  const params = new URLSearchParams({ w: '800', h: '450', fit: 'crop', auto: 'format' });
  const W = image.dimensions?.width;
  const H = image.dimensions?.height;
  if (Number.isFinite(W) && Number.isFinite(H) && W > 0 && H > 0) {
    const c = image.crop ?? {};
    const [l, t, r, b] = [c.left, c.top, c.right, c.bottom].map((v) => (unit(v) ? v : 0));
    let rect = { x: 0, y: 0, w: W, h: H };
    if (l + r < 1 && t + b < 1 && (l || t || r || b)) {
      rect = {
        x: Math.round(l * W),
        y: Math.round(t * H),
        w: Math.round((1 - l - r) * W),
        h: Math.round((1 - t - b) * H),
      };
      params.set('rect', `${rect.x},${rect.y},${rect.w},${rect.h}`);
    }
    const hs = image.hotspot;
    if (hs && unit(hs.x) && unit(hs.y) && rect.w > 0 && rect.h > 0) {
      const clamp = (v) => Math.min(1, Math.max(0, v)).toFixed(3);
      params.set('crop', 'focalpoint');
      params.set('fp-x', clamp((hs.x * W - rect.x) / rect.w));
      params.set('fp-y', clamp((hs.y * H - rect.y) / rect.h));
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
