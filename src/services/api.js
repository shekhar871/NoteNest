import { loadDiscoverCache, loadSimulateOffline, saveDiscoverCache } from './storage';

export const API_ENDPOINTS = {
  QUOTES: 'https://dummyjson.com/quotes?limit=20',
  SYNC_POSTS: 'https://jsonplaceholder.typicode.com/posts',
};

/**
 * Fetch quotes from DummyJSON, caching successful results in AsyncStorage.
 * Falls back to the last cached result if the network request fails or offline mode is simulated.
 */
export async function fetchQuotes() {
  try {
    const simulateOffline = await loadSimulateOffline();
    if (simulateOffline) {
      throw new Error('Simulated offline mode is enabled.');
    }
    const response = await fetch(API_ENDPOINTS.QUOTES);
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }
    const data = await response.json();
    if (!data || !Array.isArray(data.quotes)) {
      throw new Error('Unexpected response format from quotes API.');
    }
    await saveDiscoverCache(data.quotes);
    return {
      quotes: data.quotes,
      fromCache: false,
      cachedAt: null,
      error: null,
    };
  } catch (err) {
    const cached = await loadDiscoverCache();
    if (cached && cached.quotes.length > 0) {
      return {
        quotes: cached.quotes,
        fromCache: true,
        cachedAt: cached.cachedAt || null,
        error: err?.message || 'Unable to reach quotes server.',
      };
    }
    return {
      quotes: [],
      fromCache: false,
      cachedAt: null,
      error: err?.message || 'Unable to load quotes. Check your connection.',
    };
  }
}

/**
 * Sync a single note to JSONPlaceholder.
 */
export async function syncNoteToServer(note, { simulateOffline = false } = {}) {
  if (simulateOffline) {
    throw new Error('Simulated offline mode is enabled.');
  }
  const response = await fetch(API_ENDPOINTS.SYNC_POSTS, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      noteId: note.id,
      title: note.title || 'Untitled Note',
      body: note.body || '',
      updatedAt: note.updatedAt,
    }),
  });
  if (!response.ok) {
    throw new Error(`Sync failed with status ${response.status}`);
  }
  return response.json();
}
