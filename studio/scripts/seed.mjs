/**
 * Prints the site's built-in events and home stats as Sanity documents
 * (NDJSON), so a new Sanity project starts with the same content as the site:
 *
 *   node scripts/seed.mjs > seed.ndjson
 *   npx sanity dataset import seed.ndjson production
 *
 * Run it once, before setting VITE_SANITY_PROJECT_ID in Netlify. Importing again
 * fails on the existing ids unless you add --replace, which overwrites edits.
 */
import { bundledEvents } from '../../src/data/events.js';
import { bundledStats } from '../../src/data/stats.js';

const docs = [
  ...bundledEvents.map((e) => ({
    _id: `event-${e.id}`,
    _type: 'event',
    title: e.title,
    ...(e.ar?.title && { titleAr: e.ar.title }),
    date: e.date,
    ...(e.endDate && { endDate: e.endDate }),
    type: e.type,
    description: e.description,
    ...(e.ar?.description && { descriptionAr: e.ar.description }),
  })),
  { _id: 'homeStats', _type: 'homeStats', ...bundledStats },
];

for (const doc of docs) console.log(JSON.stringify(doc));
