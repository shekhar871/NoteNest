import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';
import SyncStatusBadge from './SyncStatusBadge';

function formatTimestamp(isoString) {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function NoteCard({ note, onPress, onRetry }) {
  const { colors, spacing, radius, typography } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radius.lg,
          padding: spacing.lg,
          marginBottom: spacing.md,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View style={styles.mainRow}>
        <View style={styles.textCol}>
          <Text
            style={[typography.heading, { color: colors.text }]}
            numberOfLines={1}
          >
            {note.title || 'Untitled Note'}
          </Text>

          {Boolean(note.body) && (
            <Text
              style={[
                typography.body,
                styles.bodyPreview,
                { color: colors.textSecondary, marginTop: spacing.xs },
              ]}
              numberOfLines={2}
            >
              {note.body}
            </Text>
          )}
        </View>

        {Boolean(note.imageUri) && (
          <Image
            source={{ uri: note.imageUri }}
            style={[
              styles.thumbnail,
              { borderRadius: radius.md, marginLeft: spacing.md, borderColor: colors.border },
            ]}
            resizeMode="cover"
          />
        )}
      </View>

      <View style={[styles.footerRow, { marginTop: spacing.md, borderTopColor: colors.border }]}>
        <View style={styles.metaLeft}>
          <SyncStatusBadge status={note.syncStatus} />
          {note.syncStatus === 'failed' && onRetry && (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onRetry();
              }}
              style={({ pressed }) => [
                styles.retryBtn,
                {
                  backgroundColor: colors.dangerBg,
                  borderRadius: radius.pill,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: 3,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.danger, fontWeight: '700', fontSize: 11 }]}>
                Retry
              </Text>
            </Pressable>
          )}
          {Boolean(note.reminderAt) && (
            <View style={styles.reminderIndicator}>
              <Ionicons name="notifications-outline" size={13} color={colors.accent} />
            </View>
          )}
        </View>

        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {formatTimestamp(note.updatedAt)}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  textCol: {
    flex: 1,
    flexShrink: 1,
  },
  bodyPreview: {
    flexShrink: 1,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderWidth: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  retryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
