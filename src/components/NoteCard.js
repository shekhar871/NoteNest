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
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Text
          style={[
            typography.heading,
            styles.title,
            { color: colors.text, marginRight: spacing.sm },
          ]}
          numberOfLines={1}
        >
          {note.title || 'Untitled Note'}
        </Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>
          {formatTimestamp(note.updatedAt)}
        </Text>
      </View>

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

      {Boolean(note.imageUri) && (
        <Image
          source={{ uri: note.imageUri }}
          style={[styles.thumbnail, { borderRadius: radius.md, marginTop: spacing.sm }]}
          resizeMode="cover"
        />
      )}

      <View style={[styles.footerRow, { marginTop: spacing.sm, gap: spacing.sm }]}>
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
                borderColor: colors.danger,
                borderRadius: radius.sm,
                paddingHorizontal: spacing.sm,
                paddingVertical: 2,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text style={[typography.caption, { color: colors.danger, fontWeight: '700' }]}>
              Retry
            </Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    flexShrink: 1,
  },
  bodyPreview: {
    flexShrink: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  retryBtn: {
    borderWidth: 1,
  },
  thumbnail: {
    width: '100%',
    height: 120,
  },
});
