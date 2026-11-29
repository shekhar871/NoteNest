import Ionicons from '@expo/vector-icons/Ionicons';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NoteCard from '../components/NoteCard';
import { useNotes } from '../hooks/NotesContext';
import { useTheme } from '../hooks/useTheme';

export default function NotesListScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const {
    notes,
    loading,
    lastOpenedNoteId,
    isOnline,
    simulateOffline,
    toggleSimulateOffline,
    retrySync,
  } = useNotes();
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
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.md }]}>
          Loading your notes...
        </Text>
      </View>
    );
  }

  const effectiveOnline = isOnline && !simulateOffline;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={{
          paddingTop: insets.top + spacing.md,
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.sm,
        }}
      >
        <View style={[styles.headerRow, { marginBottom: spacing.md }]}>
          <View>
            <Text style={[typography.hero, { color: colors.text }]}>NoteNest</Text>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 2 }]}>
              {notes.length === 1 ? '1 note' : `${notes.length} notes`}
            </Text>
          </View>

          <Pressable
            onPress={() => navigation.navigate('NoteEditor')}
            style={({ pressed }) => [
              styles.newButton,
              {
                backgroundColor: colors.primary,
                borderRadius: radius.pill,
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.sm,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="add" size={18} color={colors.primaryText} />
            <Text style={[typography.caption, { color: colors.primaryText, fontWeight: '700' }]}>
              New Note
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.searchContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.md,
              paddingHorizontal: spacing.md,
              marginBottom: spacing.sm,
            },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search notes..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.searchInput,
              typography.body,
              {
                color: colors.text,
                paddingVertical: spacing.sm,
                paddingHorizontal: spacing.sm,
              },
            ]}
          />
          {Boolean(searchQuery) && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          )}
        </View>

        <View
          style={[
            styles.settingsBar,
            {
              backgroundColor: colors.surfaceAlt,
              borderRadius: radius.md,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
              marginBottom: spacing.xs,
            },
          ]}
        >
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: effectiveOnline ? colors.success : colors.warning },
              ]}
            />
            <Text style={[typography.caption, { color: colors.textSecondary, fontWeight: '600' }]}>
              {effectiveOnline
                ? 'Online'
                : simulateOffline
                  ? 'Simulated Offline'
                  : 'Offline'}
            </Text>
          </View>

          <Pressable
            onPress={toggleSimulateOffline}
            style={({ pressed }) => [
              styles.toggleBtn,
              {
                backgroundColor: simulateOffline ? colors.warningBg : colors.surface,
                borderColor: simulateOffline ? colors.warning : colors.border,
                borderRadius: radius.pill,
                paddingHorizontal: spacing.md,
                paddingVertical: 4,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text
              style={[
                typography.caption,
                {
                  color: simulateOffline ? colors.warning : colors.textSecondary,
                  fontWeight: '600',
                  fontSize: 11,
                },
              ]}
            >
              {simulateOffline ? 'Simulate offline: ON' : 'Simulate offline: OFF'}
            </Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filteredNotes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.xs,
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
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderLeftColor: colors.accent,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  marginBottom: spacing.lg,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <View style={styles.continueTextCol}>
                <Text style={[typography.overline, { color: colors.accent }]}>
                  Continue where you left off
                </Text>
                <Text
                  style={[typography.heading, { color: colors.text, marginTop: 2 }]}
                  numberOfLines={1}
                >
                  {lastOpenedNote.title || 'Untitled Note'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null
        }
        renderItem={({ item }) => (
          <NoteCard
            note={item}
            onPress={() => navigation.navigate('NoteDetail', { noteId: item.id })}
            onRetry={() => retrySync(item.id)}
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
            <Ionicons
              name={searchQuery.trim() ? 'search-outline' : 'document-text-outline'}
              size={32}
              color={colors.textMuted}
              style={{ marginBottom: spacing.sm }}
            />
            <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.xs }]}>
              {searchQuery.trim() ? 'No matching notes' : 'Your notebook is empty'}
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center' }]}>
              {searchQuery.trim()
                ? 'Try searching with a different keyword.'
                : 'Tap "New Note" above to capture your first offline-first note.'}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  searchContainer: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
  },
  settingsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  toggleBtn: {
    borderWidth: 1,
  },
  continueCard: {
    borderWidth: 1,
    borderLeftWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  continueTextCol: {
    flex: 1,
    marginRight: 8,
  },
  emptyBox: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
