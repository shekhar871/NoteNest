import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  loadLastOpenedNoteId,
  loadNotes,
  saveLastOpenedNoteId,
  saveNotes,
} from '../services/storage';

const NotesContext = createContext(null);

function generateNoteId() {
  return `note_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function NotesProvider({ children }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastOpenedNoteId, setLastOpenedNoteId] = useState(null);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      try {
        const [storedNotes, storedLastId] = await Promise.all([
          loadNotes(),
          loadLastOpenedNoteId(),
        ]);
        if (!active) return;
        setNotes(storedNotes);
        setLastOpenedNoteId(storedLastId);
      } finally {
        if (active) setLoading(false);
      }
    }
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  const persistNotes = useCallback(async (nextNotes) => {
    setNotes(nextNotes);
    await saveNotes(nextNotes);
  }, []);

  const createNote = useCallback(
    async ({ title, body, imageUri = null, reminderAt = null, notificationId = null }) => {
      const now = new Date().toISOString();
      const newNote = {
        id: generateNoteId(),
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
      const nextNotes = [newNote, ...notes];
      await persistNotes(nextNotes);
      return newNote;
    },
    [notes, persistNotes]
  );

  const updateNote = useCallback(
    async (id, updates) => {
      const now = new Date().toISOString();
      let updated = null;
      const nextNotes = notes.map((item) => {
        if (item.id !== id) return item;
        updated = {
          ...item,
          ...updates,
          updatedAt: updates.updatedAt || now,
        };
        return updated;
      });
      if (updated) {
        await persistNotes(nextNotes);
      }
      return updated;
    },
    [notes, persistNotes]
  );

  const deleteNote = useCallback(
    async (id) => {
      const nextNotes = notes.filter((item) => item.id !== id);
      await persistNotes(nextNotes);
      if (lastOpenedNoteId === id) {
        setLastOpenedNoteId(null);
        await saveLastOpenedNoteId(null);
      }
    },
    [notes, lastOpenedNoteId, persistNotes]
  );

  const markNoteOpened = useCallback(async (id) => {
    setLastOpenedNoteId(id);
    await saveLastOpenedNoteId(id);
  }, []);

  const getNoteById = useCallback(
    (id) => notes.find((item) => item.id === id) || null,
    [notes]
  );

  return (
    <NotesContext.Provider
      value={{
        notes,
        loading,
        lastOpenedNoteId,
        createNote,
        updateNote,
        deleteNote,
        markNoteOpened,
        getNoteById,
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
