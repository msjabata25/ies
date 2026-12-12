import { useEffect, useState } from 'react';

/**
 * Makes a hook for content read live in the browser (from Sanity), with the
 * same fallbacks as useTeam():
 *   { data, status: 'loading' | 'ready', source }
 * source is 'live' (fresh), 'cached' (the last live copy this browser saw), or
 * 'bundled' (the built-in copy in src/data/).
 *
 * When the live source is connected, a returning visitor sees their cached copy
 * at once while a fresh one loads, and a first-time visitor sees a loading
 * state. If the source can't be read, the cached copy stays, or the bundled one
 * is used. One fetch per page load is shared by every component using the hook.
 *
 *   enabled   whether a live source is configured at all
 *   load      async () => raw data; throws if it can't be read
 *   bundled   the built-in raw data
 *   finish    raw data -> what components get (runs on every copy, so
 *             date-based values like event status stay current)
 *   storageKey  localStorage key for the cached copy
 */
export function createLiveContent({ name, enabled, load, bundled, finish, storageKey }) {
  const make = (raw, source) => ({ data: finish(raw), status: 'ready', source });
  const BUNDLED = make(bundled, 'bundled');

  function readCache() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved && 'data' in saved) return make(saved.data, 'cached');
    } catch {
      /* storage blocked, corrupt, or written by an older version: ignore */
    }
    return null;
  }

  function writeCache(data) {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ data, savedAt: new Date().toISOString() }));
    } catch {
      /* storage full or blocked: the site still works, just without the cache */
    }
  }

  let latest = null; // this page load's result, once it lands
  let pending = null;

  function loadOnce() {
    if (!pending) {
      pending = Promise.resolve()
        .then(load)
        .then((raw) => {
          const result = make(raw, 'live');
          writeCache(raw);
          return result;
        })
        .catch((err) => {
          console.warn(`[${name}] live content not loaded, using fallback:`, err.message);
          return readCache() ?? BUNDLED;
        })
        .then((result) => {
          latest = result;
          return result;
        });
    }
    return pending;
  }

  function initialState() {
    if (!enabled) return BUNDLED;
    return latest ?? readCache() ?? { data: finish(null), status: 'loading', source: null };
  }

  return function useLiveContent() {
    const [state, setState] = useState(initialState);

    useEffect(() => {
      if (!enabled || latest) return undefined;
      let alive = true;
      loadOnce().then((result) => {
        if (alive) setState(result);
      });
      return () => {
        alive = false;
      };
    }, []);

    return state;
  };
}
