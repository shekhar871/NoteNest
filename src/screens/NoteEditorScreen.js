import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNotes } from '../hooks/NotesContext';
import { useTheme } from '../hooks/useTheme';
import { clearDraft, loadDraft, saveDraft } from '../services/storage';

export default function NoteEditorScreen({ route, navigation }) {
  const { colors, spacing, radius, typography } = useTheme();
  const { getNoteById, createNote, updateNote } = useNotes();
  const noteId = route?.params?.noteId || null;
  const existingNote = noteId ? getNoteById(noteId) : null;

  const [title, setTitle] = useState(existingNote?.title || '');
  const [body, setBody] = useState(existingNote?.body || '');
  const [draftRestored, setDraftRestored] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionHint, setActionHint] = useState('');

  const latestDraftRef = useRef({ noteId, title, body });
  const skipDraftSaveRef = useRef(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    latestDraftRef.current = { noteId, title, body };
  }, [noteId, title, body]);

  // Restore any matching in-progress draft on mount
  useEffect(() => {
    let active = true;
    async function restore() {
      const savedDraft = await loadDraft();
      if (!active) return;
      if (savedDraft && (savedDraft.noteId || null) === noteId) {
        const hasContent = Boolean(savedDraft.title?.trim() || savedDraft.body?.trim());
        if (hasContent) {
          setTitle(savedDraft.title || '');
          setBody(savedDraft.body || '');
          setDraftRestored(true);
        }
      }
      hydratedRef.current = true;
    }
    restore();
    return () => {
      active = false;
    };
  }, [noteId]);

  // Debounced auto-save of draft while typing
  useEffect(() => {
    if (!hydratedRef.current || skipDraftSaveRef.current) return;
    const timer = setTimeout(() => {
      if (!title.trim() && !body.trim()) {
        clearDraft();
        return;
      }
      saveDraft({
        noteId,
        title,
        body,
        updatedAt: new Date().toISOString(),
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [noteId, title, body]);

  // Immediate draft persistence when app moves to background/inactive
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        if (skipDraftSaveRef.current) return;
        const current = latestDraftRef.current;
        if (current.title.trim() || current.body.trim()) {
          saveDraft({
            noteId: current.noteId,
            title: current.title,
            body: current.body,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    });
    return () => subscription.remove();
  }, []);

  const handleDiscardDraft = async () => {
    await clearDraft();
    setDraftRestored(false);
    setTitle(existingNote?.title || '');
    setBody(existingNote?.body || '');
  };

  const handleSave = async () => {
    if (!title.trim() && !body.trim()) {
      setErrorMessage('Please enter a title or note body before saving.');
      return;
    }
    setErrorMessage('');
    setSaving(true);
    skipDraftSaveRef.current = true;
    try {
      if (noteId && existingNote) {
        await updateNote(noteId, {
          title: title.trim(),
          body: body.trim(),
          syncStatus: 'pending',
          syncError: null,
        });
      } else {
        await createNote({
          title,
          body,
        });
      }
      await clearDraft();
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xl }}
        keyboardShouldPersistTaps="handled"
      >
        {draftRestored && (
          <View
            style={[
              styles.banner,
              {
                backgroundColor: colors.infoBg,
                borderColor: colors.primary,
                borderRadius: radius.md,
                padding: spacing.md,
                marginBottom: spacing.md,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.info, flex: 1 }]}>
              Restored unsaved draft
            </Text>
            <Pressable onPress={handleDiscardDraft}>
              <Text style={[typography.caption, { color: colors.danger, fontWeight: '700' }]}>
                Discard
              </Text>
            </Pressable>
          </View>
        )}

        {Boolean(errorMessage) && (
          <View
            style={[
              styles.banner,
              {
                backgroundColor: colors.dangerBg,
                borderColor: colors.danger,
                borderRadius: radius.md,
                padding: spacing.md,
                marginBottom: spacing.md,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.danger }]}>{errorMessage}</Text>
          </View>
        )}

        {Boolean(actionHint) && (
          <View
            style={[
              styles.banner,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.md,
                marginBottom: spacing.md,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.textSecondary }]}>{actionHint}</Text>
          </View>
        )}

        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.lg,
              padding: spacing.lg,
            },
          ]}
        >
          <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.xs }]}>
            Title
          </Text>
          <TextInput
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder="Note title..."
            placeholderTextColor={colors.textMuted}
            style={[
              typography.heading,
              styles.titleInput,
              {
                color: colors.text,
                borderBottomColor: colors.border,
                paddingVertical: spacing.sm,
                marginBottom: spacing.md,
              },
            ]}
          />

          <Text style={[typography.caption, { color: colors.textMuted, marginBottom: spacing.xs }]}>
            Body
          </Text>
          <TextInput
            value={body}
            onChangeText={(text) => {
              setBody(text);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder="Write your note here..."
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
            style={[
              typography.body,
              styles.bodyInput,
              {
                color: colors.text,
                paddingVertical: spacing.sm,
              },
            ]}
          />
        </View>
      </ScrollView>

      <View
        style={[
          styles.actionBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        <Pressable
          onPress={() => setActionHint('Photo attachment will be enabled in Milestone 5.')}
          style={({ pressed }) => [
            styles.secondaryButton,
            {
              backgroundColor: colors.surfaceAlt,
              borderRadius: radius.md,
              paddingVertical: spacing.sm,
              paddingHorizontal: spacing.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>
            Attach
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActionHint('Reminders will be enabled in Milestone 6.')}
          style={({ pressed }) => [
            styles.secondaryButton,
            {
              backgroundColor: colors.surfaceAlt,
              borderRadius: radius.md,
              paddingVertical: spacing.sm,
              paddingHorizontal: spacing.md,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>
            Remind
          </Text>
        </Pressable>

        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [
            styles.saveButton,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.md,
              paddingVertical: spacing.sm,
              paddingHorizontal: spacing.lg,
              opacity: pressed || saving ? 0.8 : 1,
            },
          ]}
        >
          <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
            {saving ? 'Saving...' : 'Save'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  banner: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: {
    borderWidth: 1,
  },
  titleInput: {
    borderBottomWidth: 1,
  },
  bodyInput: {
    minHeight: 180,
  },
  actionBar: {
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
