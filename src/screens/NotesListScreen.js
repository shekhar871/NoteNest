import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import NoteCard from '../components/NoteCard';
import { useNotes } from '../hooks/NotesContext';
import { useTheme } from '../hooks/useTheme';

export default function NotesListScreen({ navigation }) {
  const { notes, loading, lastOpenedNoteId } = useNotes();
  const { colors, spacing, radius, typography } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const lastOpenedNote = useMemo(() => {
    if (!lastOpenedNoteId) return null;
    return notes.find((n) => n.id === lastOpenedNoteId) || null;
  }, [notes, lastOpenedNoteId]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter((n) => {
      const titleMatch = (n.title || '').toLowerCase().includes(q);
      const bodyMatch = (n.body || '').toLowerCase().includes(q);
      return titleMatch || bodyMatch;
    });
  }, [notes, searchQuery]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.md }]}>
          Loading your notes...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
        <View style={[styles.topRow, { marginBottom: spacing.md }]}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search notes..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.searchInput,
              typography.body,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
                borderRadius: radius.md,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                marginRight: spacing.sm,
              },
            ]}
          />
          <Pressable
            onPress={() => navigation.navigate('NoteEditor')}
            style={({ pressed }) => [
              styles.newButton,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.md,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[typography.body, { color: colors.primaryText, fontWeight: '600' }]}>
              + New
            </Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filteredNotes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xxl,
          flexGrow: 1,
        }}
        ListHeaderComponent={
          lastOpenedNote ? (
            <Pressable
              onPress={() => navigation.navigate('NoteDetail', { noteId: lastOpenedNote.id })}
              style={({ pressed }) => [
                styles.continueCard,
                {
                  backgroundColor: colors.infoBg,
                  borderColor: colors.primary,
                  borderRadius: radius.lg,
                  padding: spacing.md,
                  marginBottom: spacing.lg,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Text style={[typography.caption, { color: colors.info, fontWeight: '700' }]}>
                Continue where you left off
              </Text>
              <Text
                style={[typography.heading, { color: colors.text, marginTop: spacing.xs }]}
                numberOfLines={1}
              >
                {lastOpenedNote.title || 'Untitled Note'}
              </Text>
            </Pressable>
          ) : null
        }
        renderItem={({ item }) => (
          <NoteCard
            note={item}
            onPress={() => navigation.navigate('NoteDetail', { noteId: item.id })}
          />
        )}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyBox,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: spacing.xl,
                marginTop: spacing.lg,
              },
            ]}
          >
            <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.xs }]}>
              {searchQuery.trim() ? 'No matching notes' : 'No notes yet'}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
              {searchQuery.trim()
                ? 'Try a different search keyword.'
                : 'Tap "+ New" above to write your first offline-first note.'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
  },
  newButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueCard: {
    borderWidth: 1,
  },
  emptyBox: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
