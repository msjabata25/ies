/**
 * Built-in numbers for the home-page stats ticker. When a Sanity project is
 * connected (see src/lib/sanity.js), the "Home stats" document there replaces
 * any of these it fills in. Read them through useStats() (src/lib/useStats.js).
 *
 * The keys match `stats.<key>` labels in src/i18n/en.js and ar.js, and the
 * ticker shows them in this order.
 */
export const STAT_KEYS = ['members', 'events', 'workshops', 'projects', 'hackathonHours', 'speakers'];

export const bundledStats = {
  members: 28,
  events: 12,
  workshops: 5,
  projects: 8,
  hackathonHours: 96,
  speakers: 15,
};
