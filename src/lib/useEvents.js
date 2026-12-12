import { bundledEvents, prepareEvents } from '@/data/events';

export { EVENT_TYPES } from '@/data/events';
import { createLiveContent } from './liveContent';
import { fetchEvents, sanityConfigured } from './sanity';

/**
 * Events for any component that shows them:
 *   { events, status: 'loading' | 'ready', source }
 * Events come from Sanity when it's connected (src/lib/sanity.js), otherwise
 * from src/data/events.js. Each event has its status filled in and the list is
 * sorted, as prepareEvents() does.
 */
const useLiveEvents = createLiveContent({
  name: 'events',
  enabled: sanityConfigured,
  load: fetchEvents,
  bundled: bundledEvents,
  finish: (list) => prepareEvents(Array.isArray(list) ? list : []),
  storageKey: 'ies-events-cache',
});

export function useEvents() {
  const { data, status, source } = useLiveEvents();
  return { events: data, status, source };
}
