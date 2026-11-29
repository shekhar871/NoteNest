import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import SyncStatusBadge from '../components/SyncStatusBadge';
import { useNotes } from '../hooks/NotesContext';
import { useTheme } from '../hooks/useTheme';

function formatFullDate(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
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
              borderRadius: radius.pill,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.xl,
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
            padding: spacing.xl,
          },
        ]}
      >
        <View style={[styles.metaHeader, { marginBottom: spacing.md }]}>
          <SyncStatusBadge status={note.syncStatus} />
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            {formatFullDate(note.updatedAt)}
          </Text>
        </View>

        <Text style={[typography.hero, styles.wrapText, { color: colors.text }]}>
          {note.title || 'Untitled Note'}
        </Text>

        {note.syncStatus === 'failed' && (
          <View
            style={[
              styles.failedBanner,
              {
                backgroundColor: colors.dangerBg,
                borderRadius: radius.md,
                padding: spacing.md,
                marginTop: spacing.md,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.danger, flex: 1 }]}>
              {note.syncError || 'Sync failed.'}
            </Text>
            <Pressable
              onPress={() => retrySync(note.id)}
              style={({ pressed }) => [
                styles.retryButton,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.danger,
                  borderRadius: radius.pill,
                  paddingHorizontal: spacing.md,
                  paddingVertical: 4,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.danger, fontWeight: '700' }]}>
                Retry
              </Text>
            </Pressable>
          </View>
        )}

        <View
          style={[
            styles.divider,
            { backgroundColor: colors.border, marginVertical: spacing.lg },
          ]}
        />

        <Text
          style={[
            typography.body,
            styles.wrapText,
            { color: colors.textSecondary, lineHeight: 24 },
          ]}
        >
          {note.body || 'No content'}
        </Text>

        {Boolean(note.imageUri) && (
          <Image
            source={{ uri: note.imageUri }}
            style={[
              styles.attachedImage,
              { borderRadius: radius.md, marginTop: spacing.lg, borderColor: colors.border },
            ]}
            resizeMode="cover"
          />
        )}

        {Boolean(note.reminderAt) && (
          <View
            style={[
              styles.reminderCard,
              {
                backgroundColor: colors.accentBg,
                borderColor: colors.border,
                borderRadius: radius.md,
                padding: spacing.md,
                marginTop: spacing.lg,
              },
            ]}
          >
            <Ionicons name="notifications-outline" size={18} color={colors.accent} />
            <View style={styles.reminderTextWrap}>
              <Text style={[typography.overline, { color: colors.accent }]}>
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
                  borderColor: colors.border,
                  borderRadius: radius.pill,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.xs,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.danger, fontWeight: '600' }]}>
                Remove
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={[styles.actionsRow, { marginTop: spacing.lg, gap: spacing.sm }]}>
        <Pressable
          onPress={() => navigation.navigate('NoteEditor', { noteId: note.id })}
          style={({ pressed }) => [
            styles.actionButton,
            {
              backgroundColor: colors.primary,
              borderRadius: radius.md,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons name="create-outline" size={17} color={colors.primaryText} />
          <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
            Edit Note
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setConfirmingDelete(true)}
          style={({ pressed }) => [
            styles.actionButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: radius.md,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons name="trash-outline" size={17} color={colors.danger} />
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
              marginTop: spacing.md,
            },
          ]}
        >
          <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.xs }]}>
            Delete this note?
          </Text>
          <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.md }]}>
            This removes the note, its local photo, and any scheduled reminder.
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
              <Text style={[typography.body, { color: '#FFFFFF', fontWeight: '600' }]}>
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
  metaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  wrapText: {
    flexShrink: 1,
  },
  failedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCard: {
    borderWidth: 1,
  },
  retryButton: {
    borderWidth: 1,
  },
  attachedImage: {
    width: '100%',
    height: 240,
    borderWidth: 1,
  },
  reminderCard: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  reminderTextWrap: {
    flex: 1,
  },
  cancelReminderBtn: {
    borderWidth: 1,
  },
});
