import { useEffect, useState } from 'react';
import { team as bundledMembers, committees as bundledCommittees } from '@/data/team';
import { committeesInUse, fetchTeamFromSheet, teamSheetConfigured } from './teamSheet';

/**
 * The team for any component that shows it:
 *   { members, committees, status: 'loading' | 'ready', source }
 * source is 'sheet' (fresh from the Google Sheet), 'cached' (the last sheet
 * copy this browser saw), or 'bundled' (src/data/team.js).
 *
 * With the sheet connected: a returning visitor sees their cached copy at once
 * while a fresh one loads; a first-time visitor sees a loading state. If the
 * sheet can't be read, the cached copy stays, or the bundled list is used.
 * One fetch per page load is shared by every component that calls the hook.
 */
const STORAGE_KEY = 'ies-team-cache';

function finish(members, committees, source) {
  return { members, committees: committeesInUse(committees, members), status: 'ready', source };
}

const BUNDLED = finish(bundledMembers, bundledCommittees, 'bundled');

function readCache() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.members)) return finish(saved.members, saved.committees ?? [], 'cached');
  } catch {
    /* storage blocked or corrupt: ignore */
  }
  return null;
}

function writeCache(members, committees) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ members, committees, savedAt: new Date().toISOString() }));
  } catch {
    /* storage full or blocked: the site still works, just without the cache */
  }
}

let latest = null; // the result of this page load's fetch, once it lands
let pending = null;

function loadOnce() {
  if (!pending) {
    pending = fetchTeamFromSheet()
      .then(({ members, committees }) => {
        /* resolve the list once, so a cached visit shows the same order and labels */
        const list = committees.length ? committees : bundledCommittees;
        writeCache(members, list);
        return finish(members, list, 'sheet');
      })
      .catch((err) => {
        console.warn('[team] Google Sheet not loaded, using fallback:', err.message);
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
  if (!teamSheetConfigured) return BUNDLED;
  return latest ?? readCache() ?? { members: [], committees: [], status: 'loading', source: null };
}

export function useTeam() {
  const [state, setState] = useState(initialState);

  useEffect(() => {
    if (!teamSheetConfigured || latest) return undefined;
    let alive = true;
    loadOnce().then((result) => {
      if (alive) setState(result);
    });
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
