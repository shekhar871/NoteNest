import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';

const STATUS_LABELS = {
  pending: 'Pending',
  syncing: 'Saving...',
  synced: 'Synced',
  failed: 'Failed',
};

export default function SyncStatusBadge({ status }) {
  const { colors, radius, spacing, typography } = useTheme();
  const normalized = STATUS_LABELS[status] ? status : 'pending';

  const palette = {
    pending: { bg: colors.warningBg, fg: colors.warning },
    syncing: { bg: colors.infoBg, fg: colors.info },
    synced: { bg: colors.successBg, fg: colors.success },
    failed: { bg: colors.dangerBg, fg: colors.danger },
  }[normalized];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderRadius: radius.pill,
          paddingHorizontal: spacing.sm,
          paddingVertical: 3,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: palette.fg }]} />
      <Text style={[typography.caption, { color: palette.fg, fontWeight: '600', fontSize: 11 }]}>
        {STATUS_LABELS[normalized]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
