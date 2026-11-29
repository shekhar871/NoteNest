import NetInfo from '@react-native-community/netinfo';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { syncNoteToServer } from '../services/api';
import { deletePersistedImage } from '../services/media';
import { cancelNoteReminder, scheduleNoteReminder } from '../services/notifications';
import {
  loadLastOpenedNoteId,
  loadNotes,
  loadSimulateOffline,
  saveLastOpenedNoteId,
  saveNotes,
  saveSimulateOffline,
} from '../services/storage';

const NotesContext = createContext(null);

function generateNoteId() {
  return `note_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function NotesProvider({ children }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastOpenedNoteId, setLastOpenedNoteId] = useState(null);
  const [isOnline, setIsOnline] = useState(true);
  const [simulateOffline, setSimulateOffline] = useState(false);

  const notesRef = useRef([]);
  const isOnlineRef = useRef(true);
  const simulateOfflineRef = useRef(false);
  const inFlightSyncIdsRef = useRef(new Set());
  const wasEffectiveOnlineRef = useRef(true);
  const activeViewingNoteIdRef = useRef(null);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    isOnlineRef.current = isOnline;
  }, [isOnline]);

  useEffect(() => {
    simulateOfflineRef.current = simulateOffline;
  }, [simulateOffline]);

  const applyNotePatch = useCallback(async (id, patch) => {
    const nextNotes = notesRef.current.map((item) =>
      item.id === id ? { ...item, ...patch } : item
    );
    notesRef.current = nextNotes;
    setNotes(nextNotes);
    await saveNotes(nextNotes);
  }, []);

  const syncNote = useCallback(
    async (noteId, { forceAttempt = false } = {}) => {
      const target = notesRef.current.find((n) => n.id === noteId);
      if (!target) return;
      if (inFlightSyncIdsRef.current.has(noteId)) return;

      // If device itself is offline and not forcing an explicit retry/demo attempt, keep pending
      if (!isOnlineRef.current && !forceAttempt) {
        if (target.syncStatus !== 'pending') {
          await applyNotePatch(noteId, { syncStatus: 'pending', syncError: null });
        }
        return;
      }

      // If device is offline even on save, keep pending unless simulateOffline is what's blocking
      if (!isOnlineRef.current && !simulateOfflineRef.current) {
        await applyNotePatch(noteId, { syncStatus: 'pending', syncError: null });
        return;
      }

      inFlightSyncIdsRef.current.add(noteId);
      try {
        await applyNotePatch(noteId, { syncStatus: 'syncing', syncError: null });
        const latest = notesRef.current.find((n) => n.id === noteId) || target;
        await syncNoteToServer(latest, { simulateOffline: simulateOfflineRef.current });
        await applyNotePatch(noteId, { syncStatus: 'synced', syncError: null });
      } catch (err) {
        await applyNotePatch(noteId, {
          syncStatus: 'failed',
          syncError: err?.message || 'Sync failed. Tap Retry to try again.',
        });
      } finally {
        inFlightSyncIdsRef.current.delete(noteId);
      }
    },
    [applyNotePatch]
  );

  const syncPendingNotes = useCallback(async () => {
    if (!isOnlineRef.current || simulateOfflineRef.current) return;
    const candidates = notesRef.current.filter(
      (n) => n.syncStatus === 'pending' || n.syncStatus === 'failed'
    );
    for (const note of candidates) {
      if (!inFlightSyncIdsRef.current.has(note.id)) {
        await syncNote(note.id);
      }
    }
  }, [syncNote]);

  // Hydrate notes, lastOpenedNoteId, and simulateOffline on startup
  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const [storedNotes, storedLastId, storedSimOffline, netState] = await Promise.all([
          loadNotes(),
          loadLastOpenedNoteId(),
          loadSimulateOffline(),
          NetInfo.fetch(),
        ]);
        if (!active) return;
        const online = Boolean(netState.isConnected && netState.isInternetReachable !== false);
        notesRef.current = storedNotes;
        isOnlineRef.current = online;
        simulateOfflineRef.current = storedSimOffline;
        wasEffectiveOnlineRef.current = online && !storedSimOffline;

        setNotes(storedNotes);
        setLastOpenedNoteId(storedLastId);
        setIsOnline(online);
        setSimulateOffline(storedSimOffline);

        if (online && !storedSimOffline) {
          const pending = storedNotes.filter(
            (n) => n.syncStatus === 'pending' || n.syncStatus === 'failed'
          );
          for (const item of pending) {
            syncNote(item.id);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, [syncNote]);

  // Listen to NetInfo connectivity changes and auto-sync when connectivity returns
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      isOnlineRef.current = online;
      setIsOnline(online);

      const effectiveOnline = online && !simulateOfflineRef.current;
      if (effectiveOnline && !wasEffectiveOnlineRef.current) {
        syncPendingNotes();
      }
      wasEffectiveOnlineRef.current = effectiveOnline;
    });
    return () => unsubscribe();
  }, [syncPendingNotes]);

  const toggleSimulateOffline = useCallback(async () => {
    const next = !simulateOfflineRef.current;
    simulateOfflineRef.current = next;
    setSimulateOffline(next);
    await saveSimulateOffline(next);

    const effectiveOnline = isOnlineRef.current && !next;
    if (effectiveOnline && !wasEffectiveOnlineRef.current) {
      wasEffectiveOnlineRef.current = true;
      syncPendingNotes();
    } else {
      wasEffectiveOnlineRef.current = effectiveOnline;
    }
  }, [syncPendingNotes]);

  const persistNotes = useCallback(async (nextNotes) => {
    notesRef.current = nextNotes;
    setNotes(nextNotes);
    await saveNotes(nextNotes);
  }, []);

  const createNote = useCallback(
    async ({ title, body, imageUri = null, reminderAt = null }) => {
      const now = new Date().toISOString();
      const id = generateNoteId();
      let notificationId = null;
      if (reminderAt && new Date(reminderAt).getTime() > Date.now()) {
        try {
          notificationId = await scheduleNoteReminder({
            noteId: id,
            title: title.trim(),
            body: body.trim(),
            triggerDate: new Date(reminderAt),
          });
        } catch {
          notificationId = null;
        }
      }

      const newNote = {
        id,
        title: title.trim(),
        body: body.trim(),
        imageUri,
        createdAt: now,
        updatedAt: now,
        reminderAt,
        notificationId,
        syncStatus: 'pending',
        syncError: null,
      };
      const nextNotes = [newNote, ...notesRef.current];
      await persistNotes(nextNotes);
      // Trigger sync asynchronously so save returns immediately
      syncNote(newNote.id, { forceAttempt: true });
      return newNote;
    },
    [persistNotes, syncNote]
  );

  const updateNote = useCallback(
    async (id, updates) => {
      const existing = notesRef.current.find((item) => item.id === id);
      if (!existing) return null;

      let nextNotificationId = existing.notificationId;
      let nextReminderAt =
        updates.reminderAt !== undefined ? updates.reminderAt : existing.reminderAt;

      if (updates.reminderAt !== undefined && updates.reminderAt !== existing.reminderAt) {
        if (existing.notificationId) {
          await cancelNoteReminder(existing.notificationId);
          nextNotificationId = null;
        }
        if (updates.reminderAt && new Date(updates.reminderAt).getTime() > Date.now()) {
          try {
            nextNotificationId = await scheduleNoteReminder({
              noteId: id,
              title: (updates.title ?? existing.title).trim(),
              body: (updates.body ?? existing.body).trim(),
              triggerDate: new Date(updates.reminderAt),
            });
          } catch {
            nextNotificationId = null;
          }
        }
      }

      const now = new Date().toISOString();
      let updated = null;
      const nextNotes = notesRef.current.map((item) => {
        if (item.id !== id) return item;
        updated = {
          ...item,
          ...updates,
          reminderAt: nextReminderAt,
          notificationId: nextNotificationId,
          updatedAt: updates.updatedAt || now,
        };
        return updated;
      });
      if (updated) {
        await persistNotes(nextNotes);
        if (updates.syncStatus === 'pending') {
          syncNote(id, { forceAttempt: true });
        }
      }
      return updated;
    },
    [persistNotes, syncNote]
  );

  const clearNoteReminder = useCallback(
    async (id) => {
      const existing = notesRef.current.find((item) => item.id === id);
      if (!existing) return;
      if (existing.notificationId) {
        await cancelNoteReminder(existing.notificationId);
      }
      await applyNotePatch(id, { reminderAt: null, notificationId: null });
    },
    [applyNotePatch]
  );

  const deleteNote = useCallback(
    async (id) => {
      const target = notesRef.current.find((item) => item.id === id);
      const nextNotes = notesRef.current.filter((item) => item.id !== id);
      await persistNotes(nextNotes);
      if (target?.imageUri) {
        await deletePersistedImage(target.imageUri);
      }
      if (target?.notificationId) {
        await cancelNoteReminder(target.notificationId);
      }
      if (lastOpenedNoteId === id) {
        setLastOpenedNoteId(null);
        await saveLastOpenedNoteId(null);
      }
    },
    [lastOpenedNoteId, persistNotes]
  );

  const markNoteOpened = useCallback(async (id) => {
    setLastOpenedNoteId(id);
    await saveLastOpenedNoteId(id);
  }, []);

  const getNoteById = useCallback(
    (id) => notes.find((item) => item.id === id) || null,
    [notes]
  );

  const setActiveViewingNoteId = useCallback((id) => {
    activeViewingNoteIdRef.current = id || null;
  }, []);

  const getActiveViewingNoteId = useCallback(() => activeViewingNoteIdRef.current, []);

  return (
    <NotesContext.Provider
      value={{
        notes,
        loading,
        lastOpenedNoteId,
        isOnline,
        simulateOffline,
        toggleSimulateOffline,
        createNote,
        updateNote,
        deleteNote,
        clearNoteReminder,
        markNoteOpened,
        getNoteById,
        setActiveViewingNoteId,
        getActiveViewingNoteId,
        retrySync: (id) => syncNote(id, { forceAttempt: true }),
      }}
    >
      {children}
    </NotesContext.Provider>
  );
}

export function useNotes() {
  const ctx = useContext(NotesContext);
  if (!ctx) {
    throw new Error('useNotes must be used within a NotesProvider');
  }
  return ctx;
}
