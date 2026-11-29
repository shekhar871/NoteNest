import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  NOTES: '@notenest/notes',
  DRAFT: '@notenest/draft',
  LAST_OPENED_NOTE_ID: '@notenest/last_opened_note_id',
  DISCOVER_CACHE: '@notenest/discover_cache',
  SIMULATE_OFFLINE: '@notenest/simulate_offline',
};

/**
 * Load all notes from AsyncStorage under a single JSON key.
 */
export async function loadNotes() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.NOTES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Persist the full notes array under a single JSON key.
 */
export async function saveNotes(notes) {
  await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
}

/**
 * Load the in-progress editor draft, or null if none exists.
 */
export async function loadDraft() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.DRAFT);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Save the in-progress editor draft.
 */
export async function saveDraft(draft) {
  if (!draft) {
    await AsyncStorage.removeItem(STORAGE_KEYS.DRAFT);
    return;
  }
  await AsyncStorage.setItem(STORAGE_KEYS.DRAFT, JSON.stringify(draft));
}

/**
 * Clear the saved editor draft.
 */
export async function clearDraft() {
  await AsyncStorage.removeItem(STORAGE_KEYS.DRAFT);
}

/**
 * Load the last-opened note ID.
 */
export async function loadLastOpenedNoteId() {
  try {
    return await AsyncStorage.getItem(STORAGE_KEYS.LAST_OPENED_NOTE_ID);
  } catch {
    return null;
  }
}

/**
 * Persist or clear the last-opened note ID.
 */
export async function saveLastOpenedNoteId(noteId) {
  if (!noteId) {
    await AsyncStorage.removeItem(STORAGE_KEYS.LAST_OPENED_NOTE_ID);
    return;
  }
  await AsyncStorage.setItem(STORAGE_KEYS.LAST_OPENED_NOTE_ID, String(noteId));
}

/**
 * Load cached Discover quotes from AsyncStorage.
 */
export async function loadDiscoverCache() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.DISCOVER_CACHE);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && Array.isArray(parsed.quotes) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Persist Discover quotes and timestamp to AsyncStorage.
 */
export async function saveDiscoverCache(quotes) {
  await AsyncStorage.setItem(
    STORAGE_KEYS.DISCOVER_CACHE,
    JSON.stringify({
      quotes,
      cachedAt: new Date().toISOString(),
    })
  );
}

/**
 * Load the simulate-offline toggle state.
 */
export async function loadSimulateOffline() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.SIMULATE_OFFLINE);
    return raw === 'true';
  } catch {
    return false;
  }
}

/**
 * Persist the simulate-offline toggle state.
 */
export async function saveSimulateOffline(enabled) {
  await AsyncStorage.setItem(STORAGE_KEYS.SIMULATE_OFFLINE, enabled ? 'true' : 'false');
}
