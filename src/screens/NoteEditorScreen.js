import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import PhotoAttachOverlay from '../components/PhotoAttachOverlay';
import ReminderPickerOverlay from '../components/ReminderPickerOverlay';
import { useNotes } from '../hooks/NotesContext';
import { useTheme } from '../hooks/useTheme';
import { deletePersistedImage } from '../services/media';
import { clearDraft, loadDraft, saveDraft } from '../services/storage';

export default function NoteEditorScreen({ route, navigation }) {
  const { colors, spacing, radius, typography } = useTheme();
  const { getNoteById, createNote, updateNote } = useNotes();
  const noteId = route?.params?.noteId || null;
  const existingNote = noteId ? getNoteById(noteId) : null;

  const [title, setTitle] = useState(existingNote?.title || '');
  const [body, setBody] = useState(existingNote?.body || '');
  const [imageUri, setImageUri] = useState(existingNote?.imageUri || null);
  const [reminderAt, setReminderAt] = useState(existingNote?.reminderAt || null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [showPhotoSheet, setShowPhotoSheet] = useState(false);
  const [showReminderSheet, setShowReminderSheet] = useState(false);

  const latestDraftRef = useRef({ noteId, title, body, imageUri, reminderAt });
  const skipDraftSaveRef = useRef(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    latestDraftRef.current = { noteId, title, body, imageUri, reminderAt };
  }, [noteId, title, body, imageUri, reminderAt]);

  // Restore any matching in-progress draft on mount
  useEffect(() => {
    let active = true;
    async function restore() {
      const savedDraft = await loadDraft();
      if (!active) return;
      if (savedDraft && (savedDraft.noteId || null) === noteId) {
        const hasContent = Boolean(
          savedDraft.title?.trim() ||
            savedDraft.body?.trim() ||
            savedDraft.imageUri ||
            savedDraft.reminderAt
        );
        if (hasContent) {
          setTitle(savedDraft.title || '');
          setBody(savedDraft.body || '');
          setImageUri(savedDraft.imageUri || null);
          setReminderAt(savedDraft.reminderAt || null);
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

  // Debounced auto-save of draft while typing or attaching
  useEffect(() => {
    if (!hydratedRef.current || skipDraftSaveRef.current) return;
    const timer = setTimeout(() => {
      if (!title.trim() && !body.trim() && !imageUri && !reminderAt) {
        clearDraft();
        return;
      }
      saveDraft({
        noteId,
        title,
        body,
        imageUri,
        reminderAt,
        updatedAt: new Date().toISOString(),
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [noteId, title, body, imageUri, reminderAt]);

  // Immediate draft persistence when app moves to background/inactive
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' || nextState === 'inactive') {
        if (skipDraftSaveRef.current) return;
        const current = latestDraftRef.current;
        if (
          current.title.trim() ||
          current.body.trim() ||
          current.imageUri ||
          current.reminderAt
        ) {
          saveDraft({
            noteId: current.noteId,
            title: current.title,
            body: current.body,
            imageUri: current.imageUri,
            reminderAt: current.reminderAt,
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
    setImageUri(existingNote?.imageUri || null);
    setReminderAt(existingNote?.reminderAt || null);
  };

  const handleRemovePhoto = async () => {
    const oldUri = imageUri;
    setImageUri(null);
    if (oldUri && oldUri !== existingNote?.imageUri) {
      await deletePersistedImage(oldUri);
    }
  };

  const handleSave = async () => {
    if (!title.trim() && !body.trim() && !imageUri) {
      setErrorMessage('Please enter a title, note body, or attach a photo before saving.');
      return;
    }
    setErrorMessage('');
    setSaving(true);
    skipDraftSaveRef.current = true;
    try {
      if (noteId && existingNote) {
        if (existingNote.imageUri && existingNote.imageUri !== imageUri) {
          await deletePersistedImage(existingNote.imageUri);
        }
        await updateNote(noteId, {
          title: title.trim(),
          body: body.trim(),
          imageUri,
          reminderAt,
          syncStatus: 'pending',
          syncError: null,
        });
      } else {
        await createNote({
          title,
          body,
          imageUri,
          reminderAt,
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

          {Boolean(imageUri) && (
            <View style={{ marginTop: spacing.md }}>
              <Image
                source={{ uri: imageUri }}
                style={[styles.attachedImage, { borderRadius: radius.md }]}
                resizeMode="cover"
              />
              <Pressable
                onPress={handleRemovePhoto}
                style={({ pressed }) => [
                  styles.removePhotoBtn,
                  {
                    backgroundColor: colors.dangerBg,
                    borderRadius: radius.sm,
                    paddingVertical: spacing.xs,
                    paddingHorizontal: spacing.md,
                    marginTop: spacing.sm,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[typography.caption, { color: colors.danger, fontWeight: '700' }]}>
                  Remove Photo
                </Text>
              </Pressable>
            </View>
          )}

          {Boolean(reminderAt) && (
            <View
              style={[
                styles.reminderBanner,
                {
                  backgroundColor: colors.infoBg,
                  borderColor: colors.primary,
                  borderRadius: radius.md,
                  padding: spacing.sm,
                  marginTop: spacing.md,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.info, flex: 1 }]}>
                Reminder: {new Date(reminderAt).toLocaleString()}
              </Text>
              <Pressable onPress={() => setReminderAt(null)}>
                <Text style={[typography.caption, { color: colors.danger, fontWeight: '700' }]}>
                  Clear
                </Text>
              </Pressable>
            </View>
          )}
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
          onPress={() => setShowPhotoSheet(true)}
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
            {imageUri ? 'Change Photo' : 'Attach Photo'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setShowReminderSheet(true)}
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
            {reminderAt ? 'Edit Remind' : 'Remind Me'}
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

      <PhotoAttachOverlay
        visible={showPhotoSheet}
        onAttach={(persistedUri) => setImageUri(persistedUri)}
        onClose={() => setShowPhotoSheet(false)}
      />

      <ReminderPickerOverlay
        visible={showReminderSheet}
        currentReminderAt={reminderAt}
        onSelectReminder={(date) => setReminderAt(date.toISOString())}
        onClearReminder={() => setReminderAt(null)}
        onClose={() => setShowReminderSheet(false)}
      />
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
    minHeight: 160,
  },
  attachedImage: {
    width: '100%',
    height: 200,
  },
  removePhotoBtn: {
    alignSelf: 'flex-start',
  },
  reminderBanner: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
