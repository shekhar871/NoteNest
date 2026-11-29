import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import SyncStatusBadge from '../components/SyncStatusBadge';
import { useNotes } from '../hooks/NotesContext';
import { useTheme } from '../hooks/useTheme';

function formatFullDate(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleString();
  } catch {
    return '';
  }
}

export default function NoteDetailScreen({ route, navigation }) {
  const { colors, spacing, radius, typography } = useTheme();
  const {
    getNoteById,
    deleteNote,
    clearNoteReminder,
    markNoteOpened,
    retrySync,
    setActiveViewingNoteId,
  } = useNotes();
  const noteId = route?.params?.noteId;
  const note = getNoteById(noteId);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    if (note?.id) {
      markNoteOpened(note.id);
    }
  }, [note?.id, markNoteOpened]);

  useEffect(() => {
    if (!note?.id) return undefined;
    setActiveViewingNoteId(note.id);
    const unsubFocus = navigation.addListener('focus', () => {
      setActiveViewingNoteId(note.id);
    });
    const unsubBlur = navigation.addListener('blur', () => {
      setActiveViewingNoteId(null);
    });
    return () => {
      unsubFocus();
      unsubBlur();
      setActiveViewingNoteId(null);
    };
  }, [note?.id, navigation, setActiveViewingNoteId]);

  if (!note) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, padding: spacing.lg }]}>
        <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.sm }]}>
          Note not found
        </Text>
        <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
          This note may have been deleted.
        </Text>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.md,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
            Back to Notes
          </Text>
        </Pressable>
      </View>
    );
  }

  const handleConfirmDelete = async () => {
    await deleteNote(note.id);
    navigation.goBack();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
    >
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
        <Text style={[typography.title, styles.wrapText, { color: colors.text }]}>
          {note.title || 'Untitled Note'}
        </Text>

        <Text
          style={[
            typography.caption,
            { color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.sm },
          ]}
        >
          Updated: {formatFullDate(note.updatedAt)}
        </Text>

        <View style={[styles.syncRow, { marginBottom: spacing.md, gap: spacing.sm }]}>
          <SyncStatusBadge status={note.syncStatus} />
          {note.syncStatus === 'failed' && (
            <Pressable
              onPress={() => retrySync(note.id)}
              style={({ pressed }) => [
                styles.retryButton,
                {
                  backgroundColor: colors.dangerBg,
                  borderColor: colors.danger,
                  borderRadius: radius.sm,
                  paddingHorizontal: spacing.md,
                  paddingVertical: 2,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.danger, fontWeight: '700' }]}>
                Retry Sync
              </Text>
            </Pressable>
          )}
        </View>

        {note.syncStatus === 'failed' && Boolean(note.syncError) && (
          <Text style={[typography.caption, { color: colors.danger, marginBottom: spacing.md }]}>
            {note.syncError}
          </Text>
        )}

        <Text style={[typography.body, styles.wrapText, { color: colors.textSecondary }]}>
          {note.body || 'No content'}
        </Text>

        {Boolean(note.imageUri) && (
          <Image
            source={{ uri: note.imageUri }}
            style={[styles.attachedImage, { borderRadius: radius.md, marginTop: spacing.md }]}
            resizeMode="cover"
          />
        )}

        {Boolean(note.reminderAt) && (
          <View
            style={[
              styles.reminderCard,
              {
                backgroundColor: colors.infoBg,
                borderColor: colors.primary,
                borderRadius: radius.md,
                padding: spacing.md,
                marginTop: spacing.md,
              },
            ]}
          >
            <View style={styles.reminderTextWrap}>
              <Text style={[typography.caption, { color: colors.info, fontWeight: '700' }]}>
                Reminder Scheduled
              </Text>
              <Text style={[typography.caption, { color: colors.text, marginTop: 2 }]}>
                {formatFullDate(note.reminderAt)}
              </Text>
            </View>
            <Pressable
              onPress={() => clearNoteReminder(note.id)}
              style={({ pressed }) => [
                styles.cancelReminderBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.danger,
                  borderRadius: radius.sm,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.danger, fontWeight: '700' }]}>
                Cancel
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={[styles.actionsRow, { marginTop: spacing.lg, gap: spacing.sm }]}>
        <Pressable
          onPress={() => navigation.navigate('NoteEditor', { noteId: note.id })}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.md,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
            Edit
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setConfirmingDelete(true)}
          style={({ pressed }) => [
            styles.button,
            {
              backgroundColor: colors.dangerBg,
              borderRadius: radius.md,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={[typography.body, { color: colors.danger, fontWeight: '600' }]}>
            Delete
          </Text>
        </Pressable>
      </View>

      {confirmingDelete && (
        <View
          style={[
            styles.confirmCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.danger,
              borderRadius: radius.lg,
              padding: spacing.lg,
              marginTop: spacing.lg,
            },
          ]}
        >
          <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.xs }]}>
            Delete this note?
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.md }]}>
            This action cannot be undone.
          </Text>
          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            <Pressable
              onPress={handleConfirmDelete}
              style={({ pressed }) => [
                styles.button,
                {
                  backgroundColor: colors.danger,
                  borderRadius: radius.md,
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.lg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
                Confirm Delete
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setConfirmingDelete(false)}
              style={({ pressed }) => [
                styles.button,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderRadius: radius.md,
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.lg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderWidth: 1,
  },
  wrapText: {
    flexShrink: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCard: {
    borderWidth: 1,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  retryButton: {
    borderWidth: 1,
  },
  attachedImage: {
    width: '100%',
    height: 240,
  },
  reminderCard: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reminderTextWrap: {
    flex: 1,
  },
  cancelReminderBtn: {
    borderWidth: 1,
  },
});
