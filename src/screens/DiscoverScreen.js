import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { fetchQuotes } from '../services/api';

export default function DiscoverScreen() {
  const { colors, spacing, radius, typography } = useTheme();
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const loadData = useCallback(async ({ isRefresh = false } = {}) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const result = await fetchQuotes();
      setQuotes(result.quotes);
      setFromCache(result.fromCache);
      setErrorMessage(result.error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      const result = await fetchQuotes();
      if (!active) return;
      setQuotes(result.quotes);
      setFromCache(result.fromCache);
      setErrorMessage(result.error);
      setLoading(false);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  if (loading && quotes.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, padding: spacing.lg }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[typography.body, { color: colors.textSecondary, marginTop: spacing.md }]}>
          Loading quotes...
        </Text>
      </View>
    );
  }

  if (errorMessage && quotes.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, padding: spacing.lg }]}>
        <View
          style={[
            styles.errorCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.lg,
              padding: spacing.xl,
            },
          ]}
        >
          <Ionicons
            name="cloud-offline-outline"
            size={32}
            color={colors.danger}
            style={{ marginBottom: spacing.sm }}
          />
          <Text style={[typography.heading, { color: colors.text, marginBottom: spacing.xs }]}>
            Could not load quotes
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
            ]}
          >
            {errorMessage}
          </Text>
          <Pressable
            onPress={() => loadData()}
            style={({ pressed }) => [
              styles.retryButton,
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
              Retry
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={quotes}
        keyExtractor={(item) => String(item.id)}
        refreshing={refreshing}
        onRefresh={() => loadData({ isRefresh: true })}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.xxl,
        }}
        ListHeaderComponent={
          fromCache ? (
            <View
              style={[
                styles.offlineBanner,
                {
                  backgroundColor: colors.warningBg,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  padding: spacing.md,
                  marginBottom: spacing.md,
                },
              ]}
            >
              <View style={styles.offlineBannerText}>
                <Text style={[typography.overline, { color: colors.warning }]}>
                  Offline copy
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                  Showing last saved quotes because the network request failed.
                </Text>
              </View>
              <Pressable
                onPress={() => loadData({ isRefresh: true })}
                style={({ pressed }) => [
                  styles.smallRetry,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.pill,
                    paddingVertical: spacing.xs,
                    paddingHorizontal: spacing.md,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[typography.caption, { color: colors.warning, fontWeight: '700' }]}>
                  Retry
                </Text>
              </Pressable>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderLeftColor: colors.accent,
                borderRadius: radius.lg,
                padding: spacing.lg,
                marginBottom: spacing.md,
              },
            ]}
          >
            <Text
              style={[
                typography.body,
                styles.quoteText,
                { color: colors.text, lineHeight: 23 },
              ]}
            >
              &ldquo;{item.quote}&rdquo;
            </Text>
            <Text
              style={[
                typography.caption,
                { color: colors.textMuted, marginTop: spacing.md, fontWeight: '600' },
              ]}
            >
              — {item.author || 'Unknown'}
            </Text>
          </View>
        )}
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
  errorCard: {
    borderWidth: 1,
    alignItems: 'center',
    width: '100%',
  },
  retryButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineBanner: {
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  offlineBannerText: {
    flex: 1,
  },
  smallRetry: {
    borderWidth: 1,
  },
  card: {
    borderWidth: 1,
    borderLeftWidth: 3,
  },
  quoteText: {
    flexShrink: 1,
  },
});
