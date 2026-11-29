import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../hooks/useTheme';

export default function NotesListScreen({ navigation }) {
  const { colors, spacing, radius, typography } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background, padding: spacing.lg }]}>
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
        <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.sm }]}>
          NoteNest
        </Text>
        <Text style={[typography.body, { color: colors.textSecondary, marginBottom: spacing.lg }]}>
          Your offline-first notes workspace is ready.
        </Text>
        <View style={[styles.actionsRow, { gap: spacing.sm }]}>
          <Pressable
            onPress={() => navigation.navigate('NoteEditor')}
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
              New Note
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('NoteDetail', { noteId: 'sample-1' })}
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: colors.surfaceAlt,
                borderRadius: radius.md,
                paddingVertical: spacing.md,
                paddingHorizontal: spacing.lg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[typography.body, { color: colors.text, fontWeight: '600' }]}>
              Sample Detail
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  card: {
    borderWidth: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
