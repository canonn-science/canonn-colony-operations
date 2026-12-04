/**
 * The last full system list, kept in the browser across page loads. It runs to over 10 MB, well
 * past what localStorage holds, so it goes in the Cache API. Every failure (no Cache API, quota,
 * a damaged entry) reads as "nothing saved": the caller fetches as usual.
 */
const SYSTEMS_CACHE_NAME = 'canonn-bgs:systems:v1';
/** The header the entry's fetch time (epoch ms) is kept in. */
const FETCHED_AT_HEADER = 'x-fetched-at';

export interface SavedSystems<T> {
  response: T;
  /** When it came from the API (epoch ms). */
  fetchedAt: number;
}

/** The list saved for `url`, if it was fetched less than `maxAgeMs` ago; otherwise null. */
export async function readSavedSystems<T>(url: string, maxAgeMs: number): Promise<SavedSystems<T> | null> {
  try {
    const cache = await caches.open(SYSTEMS_CACHE_NAME);
    const entry = await cache.match(url);
    const fetchedAt = Number(entry?.headers.get(FETCHED_AT_HEADER));
    if (!entry || !fetchedAt || Date.now() - fetchedAt >= maxAgeMs) {
      return null;
    }
    return { response: (await entry.json()) as T, fetchedAt };
  } catch {
    return null;
  }
}

/** Saves a just-fetched list for `url`, replacing any earlier one. */
export async function saveSystems(url: string, response: unknown, fetchedAt: number): Promise<void> {
  try {
    const cache = await caches.open(SYSTEMS_CACHE_NAME);
    await cache.put(url, new Response(JSON.stringify(response), { headers: { [FETCHED_AT_HEADER]: String(fetchedAt) } }));
  } catch {
    // Not saved: the next page load fetches from the API.
  }
}
