import { bundledStats } from '@/data/stats';

export { STAT_KEYS } from '@/data/stats';
import { createLiveContent } from './liveContent';
import { fetchStats, sanityConfigured } from './sanity';

/**
 * Home-page stats: { stats, status: 'loading' | 'ready', source }
 * Numbers filled in on Sanity's "Home stats" document replace the built-in
 * ones in src/data/stats.js; any left empty keep their built-in value.
 */
const useLiveStats = createLiveContent({
  name: 'stats',
  enabled: sanityConfigured,
  load: fetchStats,
  bundled: {},
  finish: (fromSanity) => ({ ...bundledStats, ...(fromSanity ?? {}) }),
  storageKey: 'ies-stats-cache',
});

export function useStats() {
  const { data, status, source } = useLiveStats();
  return { stats: data, status, source };
}
