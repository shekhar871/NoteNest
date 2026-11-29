import Ionicons from '@expo/vector-icons/Ionicons';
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
      setErrorMessage('Add a title, some text, or a photo before saving.');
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
                backgroundColor: colors.accentBg,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.md,
                marginBottom: spacing.md,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.accent, flex: 1 }]}>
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
            styles.canvasCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.lg,
              padding: spacing.xl,
            },
          ]}
        >
          <TextInput
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder="Title"
            placeholderTextColor={colors.textMuted}
            style={[
              typography.hero,
              styles.titleInput,
              {
                color: colors.text,
                paddingVertical: spacing.xs,
                marginBottom: spacing.md,
              },
            ]}
          />

          <TextInput
            value={body}
            onChangeText={(text) => {
              setBody(text);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder="Start writing..."
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
            style={[
              typography.body,
              styles.bodyInput,
              {
                color: colors.text,
                lineHeight: 24,
              },
            ]}
          />

          {Boolean(imageUri) && (
            <View style={{ marginTop: spacing.lg }}>
              <Image
                source={{ uri: imageUri }}
                style={[
                  styles.attachedImage,
                  { borderRadius: radius.md, borderColor: colors.border },
                ]}
                resizeMode="cover"
              />
              <Pressable
                onPress={handleRemovePhoto}
                style={({ pressed }) => [
                  styles.removePhotoBtn,
                  {
                    backgroundColor: colors.dangerBg,
                    borderRadius: radius.pill,
                    paddingVertical: spacing.xs,
                    paddingHorizontal: spacing.md,
                    marginTop: spacing.sm,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[typography.caption, { color: colors.danger, fontWeight: '600' }]}>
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
                  backgroundColor: colors.accentBg,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  marginTop: spacing.lg,
                },
              ]}
            >
              <Ionicons name="notifications-outline" size={16} color={colors.accent} />
              <Text style={[typography.caption, { color: colors.text, flex: 1 }]}>
                {new Date(reminderAt).toLocaleString()}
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
        <View style={[styles.toolGroup, { gap: spacing.sm }]}>
          <Pressable
            onPress={() => setShowPhotoSheet(true)}
            style={({ pressed }) => [
              styles.toolButton,
              {
                backgroundColor: colors.surfaceAlt,
                borderRadius: radius.pill,
                paddingVertical: spacing.sm,
                paddingHorizontal: spacing.md,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="image-outline" size={16} color={colors.text} />
            <Text style={[typography.caption, { color: colors.text, fontWeight: '600' }]}>
              {imageUri ? 'Photo' : 'Attach'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setShowReminderSheet(true)}
            style={({ pressed }) => [
              styles.toolButton,
              {
                backgroundColor: reminderAt ? colors.accentBg : colors.surfaceAlt,
                borderRadius: radius.pill,
                paddingVertical: spacing.sm,
                paddingHorizontal: spacing.md,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name="notifications-outline"
              size={16}
              color={reminderAt ? colors.accent : colors.text}
            />
            <Text
              style={[
                typography.caption,
                { color: reminderAt ? colors.accent : colors.text, fontWeight: '600' },
              ]}
            >
              Remind
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={handleSave}
          disabled={saving}
          style={({ pressed }) => [
            styles.saveButton,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.pill,
              paddingVertical: spacing.sm,
              paddingHorizontal: spacing.xl,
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
  canvasCard: {
    borderWidth: 1,
    minHeight: 300,
  },
  titleInput: {
    paddingHorizontal: 0,
  },
  bodyInput: {
    minHeight: 180,
    paddingHorizontal: 0,
  },
  attachedImage: {
    width: '100%',
    height: 200,
    borderWidth: 1,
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
    justifyContent: 'space-between',
  },
  toolGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toolButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  saveButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
