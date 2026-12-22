import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { jellyfinApi } from '../services/jellyfinApi';
import { MediaItem } from '../types/jellyfin';
import { useColors, spacing, radius, fonts, ThemeColors } from '../theme';
import FallbackImage from '../components/FallbackImage';

export default function SearchScreen() {
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!term.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    const handle = setTimeout(() => {
      jellyfinApi
        .search(term)
        .then((items) => {
          setResults(items);
          setSearched(true);
        })
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 350);
    return () => clearTimeout(handle);
  }, [term]);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <TextInput
          style={styles.input}
          placeholder="Search movies, shows, episodes…"
          placeholderTextColor={colors.textFaint}
          value={term}
          onChangeText={setTerm}
          autoFocus
          autoCapitalize="none"
          returnKeyType="search"
        />
        <TouchableOpacity onPress={() => router.back()} style={styles.cancelButton}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </SafeAreaView>

      {loading ? (
        <ActivityIndicator color={colors.accent2} style={{ marginTop: spacing.xl }} />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.Id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.row}
              activeOpacity={0.7}
              onPress={() => router.push(`/item/${item.Id}`)}
            >
              <FallbackImage
                uri={jellyfinApi.getImageUrl(item.Id, 'Primary')}
                label={item.Name}
                style={styles.thumb}
                contentFit="cover"
              />
              <View style={styles.info}>
                <Text style={styles.title} numberOfLines={1}>{item.Name}</Text>
                <Text style={styles.subtitle}>
                  {item.Type}{item.ProductionYear ? ` · ${item.ProductionYear}` : ''}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            searched ? <Text style={styles.emptyText}>No results for "{term}"</Text> : undefined
          }
        />
      )}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  cancelButton: {
    paddingHorizontal: spacing.xs,
  },
  cancelText: {
    color: colors.accent2,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  listContent: {
    padding: spacing.md,
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  thumb: {
    width: 56,
    height: 80,
    borderRadius: radius.sm,
    backgroundColor: colors.bgCard,
  },
  info: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  subtitle: {
    color: colors.textFaint,
    fontFamily: fonts.medium,
    fontSize: 12,
    marginTop: 2,
  },
  emptyText: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 14,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
  });
}
