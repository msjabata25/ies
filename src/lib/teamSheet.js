/**
 * Team members and committees, read live from a Google Sheet so the board can
 * add or change people without a code change or a Netlify deploy.
 *
 * The sheet has a Members tab and a Committees tab (plus a "How to edit" tab
 * for editors). Each tab is published to the web as CSV
 * (File → Share → Publish to web → pick the tab → Comma-separated values),
 * and the two links are set below as defaults. They are public read-only
 * links, so they can live in the code; no Netlify setting is needed.
 * To point a build at another sheet, set these environment variables (in
 * .env.local or Netlify's environment variables); an empty value turns the
 * sheet off and the site uses src/data/team.js:
 *
 *   VITE_TEAM_MEMBERS_CSV     the Members tab's CSV link
 *   VITE_TEAM_COMMITTEES_CSV  the Committees tab's CSV link (optional)
 *
 * Members tab headers (matched loosely: case, spaces and brackets are ignored):
 *   Name*, Name (Arabic), Role, Role (Arabic), Committee*, Bio, Bio (Arabic),
 *   Photo link, Instagram, LinkedIn, Show on site (yes / no; empty means yes)
 * Committees tab headers:
 *   Committee* (the id used in the Members tab), Label (English), Label (Arabic)
 *
 * Rows are turned into the same shapes as src/data/team.js, so the components
 * don't care where the data came from. Google caches published CSV for a few
 * minutes, so an edit can take that long to show.
 *
 * To swap this for a CMS later, replace fetchTeamFromSheet() with a loader that
 * returns the same { members, committees } and leave the hook alone.
 */
import { parseCsv, rowsToRecords } from './csv';
import { scatterPositions } from '@/data/team';

/* "IES JUST website members" sheet, Members (gid 0) and Committees (gid 1) tabs, published as CSV */
const SHEET_PUB = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQVZLe0VAm_FFukqAjFNWQcXiwTbC0MA1_RoBdj_zuhejJLKrFF3PWgiDK1GGaMFYoipCXbJ_69ZqQd/pub';
const DEFAULT_MEMBERS_CSV = `${SHEET_PUB}?gid=0&single=true&output=csv`;
const DEFAULT_COMMITTEES_CSV = `${SHEET_PUB}?gid=1&single=true&output=csv`;

const MEMBERS_CSV = import.meta.env.VITE_TEAM_MEMBERS_CSV ?? DEFAULT_MEMBERS_CSV;
const COMMITTEES_CSV = import.meta.env.VITE_TEAM_COMMITTEES_CSV ?? DEFAULT_COMMITTEES_CSV;
const FETCH_TIMEOUT_MS = 10000;

/** True when the site should read the team from the sheet. */
export const teamSheetConfigured = Boolean(MEMBERS_CSV);

async function fetchCsv(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const text = await res.text();
    /* An unpublished or private sheet answers with Google's sign-in page, not CSV. */
    if (/^\s*</.test(text)) throw new Error(`expected CSV from ${url} but got HTML (is the tab published?)`);
    return rowsToRecords(parseCsv(text));
  } finally {
    clearTimeout(timer);
  }
}

const HIDDEN = new Set(['no', 'n', 'false', '0', 'hide', 'hidden', 'لا']);

/** Only web links; anything else (javascript:, data:, typos) is dropped. */
function safeUrl(value) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Photos: a Google Drive "share" link points at a viewer page, not an image,
 * so it is rewritten to Drive's thumbnail URL (the file must be shared as
 * "anyone with the link"). A site-relative path like /team/ahmad.jpg also works.
 */
function photoUrl(value) {
  if (!value) return undefined;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  const url = safeUrl(value);
  if (!url) return undefined;
  const drive = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/);
  return drive ? `https://drive.google.com/thumbnail?id=${drive[1]}&sz=w400` : url;
}

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, '-').replace(/^-+|-+$/g, '') || 'member';
}

function arabic(fields) {
  const entries = Object.entries(fields).filter(([, v]) => v);
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export function membersFromRecords({ headers, records }) {
  /* A tab cleared down to nothing, headers included, means no members, not a broken sheet */
  if (!headers.length) return [];
  if (!headers.includes('name') || !headers.includes('committee')) {
    throw new Error('Members tab needs "Name" and "Committee" columns');
  }
  return records
    .filter((r) => r.name && r.committee && !HIDDEN.has((r.showonsite ?? '').toLowerCase()))
    .map((r, i) => {
      const instagram = safeUrl(r.instagram);
      const linkedin = safeUrl(r.linkedin);
      return {
        id: `member-${i + 1}-${slug(r.name)}`,
        name: r.name,
        role: r.role ?? '',
        committee: r.committee,
        bio: r.bio ?? '',
        photo: photoUrl(r.photolink || r.photo),
        socials: instagram || linkedin ? { instagram, linkedin } : undefined,
        scatter: scatterPositions[i % scatterPositions.length],
        ar: arabic({ name: r.namearabic, role: r.rolearabic, bio: r.bioarabic }),
      };
    });
}

export function committeesFromRecords({ headers, records }) {
  if (!headers.includes('committee')) throw new Error('Committees tab needs a "Committee" column');
  const seen = new Set();
  return records
    .filter((r) => r.committee && !seen.has(r.committee) && seen.add(r.committee))
    .map((r) => ({
      id: r.committee,
      name: r.labelenglish || undefined,
      ar: arabic({ name: r.labelarabic }),
    }));
}

/**
 * Committees to show: the sheet's (or the built-in) list in its order, then any
 * committee a member uses that the list forgot, and only those with members.
 */
export function committeesInUse(list, members) {
  const used = new Set(members.map((m) => m.committee));
  const known = new Set(list.map((c) => c.id));
  const extra = [...used].filter((id) => !known.has(id)).map((id) => ({ id }));
  return [...list, ...extra].filter((c) => used.has(c.id));
}

/** Fetches and parses both tabs. Throws if the members can't be read. */
export async function fetchTeamFromSheet() {
  const [membersCsv, committeesCsv] = await Promise.all([
    fetchCsv(MEMBERS_CSV),
    /* The committees tab is a nice-to-have: without it, ids are used as labels. */
    COMMITTEES_CSV
      ? fetchCsv(COMMITTEES_CSV).catch((err) => {
          console.warn('[team] committees tab not loaded:', err.message);
          return null;
        })
      : null,
  ]);
  const members = membersFromRecords(membersCsv);
  let committees = [];
  if (committeesCsv) {
    try {
      committees = committeesFromRecords(committeesCsv);
    } catch (err) {
      console.warn('[team] committees tab ignored:', err.message);
    }
  }
  return { members, committees };
}
