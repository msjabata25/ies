/**
 * Writes the site's built-in events and home stats to seed.ndjson as Sanity
 * documents, so a new Sanity project starts with the same content as the site:
 *
 *   node scripts/seed.mjs
 *   npx sanity dataset import seed.ndjson --dataset production
 *
 * It writes the file itself (UTF-8) because Windows PowerShell's `>` would
 * save it as UTF-16, which the import can't read.
 *
 * Run it once, before setting VITE_SANITY_PROJECT_ID in Netlify. Importing again
 * fails on the existing ids unless you add --replace, which overwrites edits.
 */
import { writeFileSync } from 'node:fs';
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

writeFileSync('seed.ndjson', docs.map((doc) => JSON.stringify(doc)).join('\n') + '\n', 'utf8');
console.log(`Wrote seed.ndjson with ${docs.length} documents`);
