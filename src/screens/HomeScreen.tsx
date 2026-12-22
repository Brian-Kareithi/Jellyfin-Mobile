import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ScrollViewInstance,
} from 'react-native';
import { useRouter } from 'expo-router';
import { jellyfinApi } from '../services/jellyfinApi';
import { MediaItem, Library } from '../types/jellyfin';
import { FlashList } from '@shopify/flash-list';
import { useLibraryOrderStore, applyLibraryOrder } from '../store/libraryOrderStore';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import FallbackImage from '../components/FallbackImage';
import SplashLoader from '../components/SplashLoader';
import { useCastStore } from '../store/castStore';
import { useColors, spacing, radius, fonts, typography, formatRuntime, ThemeColors } from '../theme';

type ViewMode = 'dashboard' | 'library';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const HERO_HEIGHT = SCREEN_HEIGHT * 0.72;
const HERO_INTERVAL_MS = 2200;
const HERO_SHUFFLE_MS = 3 * 60 * 1000;
const HERO_POOL_SIZE = 20;

function heroImageUrl(item: MediaItem): string {
  const hasBackdrop = (item.BackdropImageTags && item.BackdropImageTags.length > 0) || !!item.ImageTags?.Backdrop;
  return jellyfinApi.getImageUrl(item.Id, hasBackdrop ? 'Backdrop' : 'Primary');
}

function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const COLLECTION_LABELS: Record<string, string> = {
  movies: 'Movies',
  tvshows: 'TV Shows',
  music: 'Music',
  books: 'Books',
  homevideos: 'Home Videos',
  boxsets: 'Collections',
  photos: 'Photos',
  playlists: 'Playlists',
};

function getCollectionLabel(collectionType?: string): string {
  if (collectionType && COLLECTION_LABELS[collectionType]) {
    return COLLECTION_LABELS[collectionType];
  }
  return 'Media';
}

export default function HomeScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [heroItems, setHeroItems] = useState<MediaItem[]>([]);
  const [continueWatching, setContinueWatching] = useState<MediaItem[]>([]);
  const [nextUp, setNextUp] = useState<MediaItem[]>([]);
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [recentByType, setRecentByType] = useState<{ label: string; data: MediaItem[] }[]>([]);
  const [selectedLibrary, setSelectedLibrary] = useState<Library | null>(null);
  const [libraryItems, setLibraryItems] = useState<MediaItem[]>([]);
  const [loadingLibItems, setLoadingLibItems] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('dashboard');
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const heroScrollRef = useRef<ScrollViewInstance>(null);
  const router = useRouter();
  const castTarget = useCastStore((s) => s.target);
  const { order: libraryOrder, load: loadLibraryOrder } = useLibraryOrderStore();

  useEffect(() => {
    if (heroItems.length <= 1 || heroPaused) return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => {
        const next = (prev + 1) % heroItems.length;
        heroScrollRef.current?.scrollTo({ x: next * SCREEN_WIDTH, animated: true });
        return next;
      });
    }, HERO_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [heroItems.length, heroPaused]);

  // Reshuffle the hero order every few minutes so the loop doesn't feel repetitive.
  useEffect(() => {
    if (heroItems.length <= 1) return;
    const timer = setInterval(() => {
      setHeroItems((prev) => shuffle(prev));
      setHeroIndex(0);
      heroScrollRef.current?.scrollTo({ x: 0, animated: false });
    }, HERO_SHUFFLE_MS);
    return () => clearInterval(timer);
  }, [heroItems.length]);

  const handleHeroMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setHeroIndex(index);
  };

  const toggleHeroPause = () => setHeroPaused((p) => !p);

  const handleHeroPlay = (item: MediaItem) => {
    if (item.Type === 'Series') {
      router.push(`/item/${item.Id}`);
      return;
    }
    if (castTarget) {
      jellyfinApi.playOnSession(castTarget.sessionId, item.Id).catch(() => {});
      return;
    }
    router.push(`/player/${item.Id}`);
  };

  const loadData = useCallback(async () => {
    try {
      const [continueData, libs, nextUpData] = await Promise.all([
        jellyfinApi.getContinueWatching(),
        jellyfinApi.getLibraries(),
        jellyfinApi.getNextUp(),
        loadLibraryOrder(),
      ]);
      setContinueWatching(continueData);
      setLibraries(libs);
      setNextUp(nextUpData);

      const movieLib = libs.find((l) => l.CollectionType === 'movies');
      const tvLib = libs.find((l) => l.CollectionType === 'tvshows');
      const musicLib = libs.find((l) => l.CollectionType === 'music');

      const [allRecent, movieRecent, tvRecent, musicRecent] = await Promise.all([
        jellyfinApi.getLatestMedia(),
        movieLib ? jellyfinApi.getLatestMedia(movieLib.Id) : Promise.resolve([]),
        tvLib ? jellyfinApi.getLatestMedia(tvLib.Id) : Promise.resolve([]),
        musicLib ? jellyfinApi.getLatestMedia(musicLib.Id) : Promise.resolve([]),
      ]);

      setRecentByType(
        [
          { label: 'Recently Added: TV Shows', data: tvRecent },
          { label: 'Recently Added: Movies', data: movieRecent },
          { label: 'Recently Added: Music', data: musicRecent },
          { label: 'Recently Added', data: allRecent },
        ].filter((s) => s.data.length > 0)
      );

      const seen = new Set<string>();
      const pool: MediaItem[] = [];
      for (const candidate of [...allRecent, ...movieRecent, ...tvRecent]) {
        if (candidate.Type !== 'Movie' && candidate.Type !== 'Series') continue;
        if (seen.has(candidate.Id)) continue;
        seen.add(candidate.Id);
        pool.push(candidate);
        if (pool.length >= HERO_POOL_SIZE) break;
      }
      setHeroItems(shuffle(pool.length > 0 ? pool : allRecent.slice(0, HERO_POOL_SIZE)));
      setHeroIndex(0);
    } catch (error: any) {
      const status = error?.status || '';
      const body = error?.body || '';
      const url = error?.url || '';
      console.error('Home data error:', status, url, body.slice(0, 500));
    } finally {
      setLoading(false);
    }
  }, [loadLibraryOrder]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    if (selectedLibrary) {
      await loadLibraryItems(selectedLibrary);
    }
    setRefreshing(false);
  }, [loadData, selectedLibrary]);

  const loadLibraryItems = async (library: Library) => {
    setLoadingLibItems(true);
    try {
      const items = await jellyfinApi.getMediaItems(library.Id);
      setLibraryItems(items);
    } catch (error) {
      console.error('Error loading library items:', error);
      setLibraryItems([]);
    } finally {
      setLoadingLibItems(false);
    }
  };

  const handleLibraryPress = async (library: Library) => {
    setSelectedLibrary(library);
    setViewMode('library');
    await loadLibraryItems(library);
  };

  const handleBackToDashboard = () => {
    setViewMode('dashboard');
    setSelectedLibrary(null);
    setLibraryItems([]);
  };

  const renderMediaCard = ({ item }: { item: MediaItem }) => (
    <TouchableOpacity
      style={styles.mediaCard}
      activeOpacity={0.7}
      onPress={() => router.push(`/item/${item.Id}`)}
    >
      <FallbackImage
        uri={jellyfinApi.getImageUrl(item.Id, 'Primary')}
        label={item.Name}
        style={styles.mediaImage}
        contentFit="cover"
        transition={150}
      />
      <View style={styles.mediaInfo}>
        <Text style={styles.mediaTitle} numberOfLines={1}>
          {item.Type === 'Episode' ? item.SeriesName || item.Name : item.Name}
        </Text>
        {item.ProductionYear ? (
          <Text style={styles.mediaYear}>{item.ProductionYear}</Text>
        ) : null}
      </View>
      {item.UserData && item.UserData.PlayedPercentage ? (
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${item.UserData.PlayedPercentage}%` }]} />
        </View>
      ) : null}
    </TouchableOpacity>
  );

  const orderedLibraries = applyLibraryOrder(libraries, libraryOrder);

  const renderLibraryCard = (library: Library) => {
    const label = getCollectionLabel(library.CollectionType);
    const selected = selectedLibrary?.Id === library.Id;
    return (
      <TouchableOpacity
        key={library.Id}
        style={styles.libraryCard}
        onPress={() => handleLibraryPress(library)}
        activeOpacity={0.7}
      >
        <View style={[styles.libraryImageWrap, selected && styles.libraryImageWrapSelected]}>
          <FallbackImage
            uri={library.ImageTags?.Primary ? jellyfinApi.getImageUrl(library.Id, 'Primary') : null}
            label={label}
            style={styles.libraryImage}
            contentFit="cover"
          />
        </View>
        <Text style={styles.libraryName} numberOfLines={1}>{library.Name}</Text>
      </TouchableOpacity>
    );
  };

  const renderSection = (title: string, data: MediaItem[]) =>
    data.length > 0 ? (
      <View style={styles.section} key={title}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <FlashList
          data={data}
          renderItem={renderMediaCard}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
        />
      </View>
    ) : null;

  const renderHero = () => {
    if (heroItems.length === 0) return null;
    return (
      <View style={styles.hero}>
        <ScrollView
          ref={heroScrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleHeroMomentumEnd}
        >
          {heroItems.map((item) => {
            const metaParts = [
              item.ProductionYear ? String(item.ProductionYear) : null,
              formatRuntime(item.RunTimeTicks) || null,
              item.OfficialRating || null,
            ].filter(Boolean);
            return (
              <View key={item.Id} style={styles.heroSlide}>
                <FallbackImage
                  uri={heroImageUrl(item)}
                  label={item.Name}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={200}
                />
                <TouchableOpacity
                  style={StyleSheet.absoluteFill}
                  activeOpacity={1}
                  onPress={toggleHeroPause}
                />
                <View style={styles.heroOverlay} pointerEvents="box-none">
                  {heroPaused && (
                    <View style={styles.heroPauseBadge} pointerEvents="none">
                      <Text style={styles.heroPauseBadgeText}>⏸</Text>
                    </View>
                  )}
                  {heroItems.length > 1 && (
                    <View style={styles.heroDots} pointerEvents="none">
                      {heroItems.map((dotItem, i) => (
                        <View key={dotItem.Id} style={[styles.heroDot, i === heroIndex && styles.heroDotActive]} />
                      ))}
                    </View>
                  )}
                  <TouchableOpacity onPress={() => router.push(`/item/${item.Id}`)} activeOpacity={0.8}>
                    <Text style={styles.heroTitle} numberOfLines={2}>{item.Name}</Text>
                  </TouchableOpacity>
                  {metaParts.length > 0 && (
                    <View style={styles.heroMetaRow}>
                      {metaParts.map((m, i) => (
                        <React.Fragment key={m}>
                          {i > 0 && <Text style={styles.heroMetaDot}>•</Text>}
                          <Text style={styles.heroMetaText}>{m}</Text>
                        </React.Fragment>
                      ))}
                      {item.CommunityRating ? (
                        <>
                          <Text style={styles.heroMetaDot}>•</Text>
                          <Text style={styles.heroRating}>★ {item.CommunityRating.toFixed(1)}</Text>
                        </>
                      ) : null}
                    </View>
                  )}
                  {item.Genres && item.Genres.length > 0 && (
                    <Text style={styles.heroGenres} numberOfLines={1}>{item.Genres.join(' · ')}</Text>
                  )}
                  <View style={styles.heroButtonRow}>
                    <TouchableOpacity
                      style={styles.heroPlayButton}
                      onPress={() => handleHeroPlay(item)}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.heroPlayIcon}>▶</Text>
                      <Text style={styles.heroPlayText}>
                        {item.Type === 'Series' ? 'Episodes' : 'Play'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.heroInfoButton}
                      onPress={() => router.push(`/item/${item.Id}`)}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.heroInfoText}>Details</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <TopBar />

      {loading ? (
        <SplashLoader />
      ) : viewMode === 'dashboard' ? (
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.dashboardContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent2}
            />
          }
        >
          {renderHero()}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Libraries</Text>
            {orderedLibraries.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.listContainer}
              >
                {orderedLibraries.map(renderLibraryCard)}
              </ScrollView>
            ) : (
              <Text style={styles.emptyText}>No libraries found</Text>
            )}
          </View>

          {renderSection('Continue Watching', continueWatching)}
          {renderSection('Next Up', nextUp)}
          {recentByType.map((s) => renderSection(s.label, s.data))}
        </ScrollView>
      ) : (
        <View style={styles.content}>
          <View style={styles.libraryHeader}>
            <TouchableOpacity onPress={handleBackToDashboard}>
              <Text style={styles.backText}>{'< Home'}</Text>
            </TouchableOpacity>
            <Text style={styles.sectionTitle}>{selectedLibrary?.Name}</Text>
            <View style={{ width: 50 }} />
          </View>
          {loadingLibItems ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.accent2} />
            </View>
          ) : libraryItems.length > 0 ? (
            <FlashList
              data={libraryItems}
              renderItem={renderMediaCard}
              numColumns={3}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.gridContainer}
            />
          ) : (
            <View style={styles.loadingContainer}>
              <Text style={styles.emptyText}>This library is empty</Text>
            </View>
          )}
        </View>
      )}

      <BottomNav />
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flex: 1,
  },
  dashboardContent: {
    paddingBottom: 140,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hero: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
  },
  heroSlide: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
    backgroundColor: colors.bgElevated,
  },
  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  heroTitle: {
    ...typography.display,
    fontSize: 28,
    color: '#ffffff',
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    flexWrap: 'wrap',
  },
  heroMetaText: {
    color: 'rgba(255,255,255,0.78)',
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  heroMetaDot: {
    color: 'rgba(255,255,255,0.45)',
    marginHorizontal: spacing.sm,
  },
  heroRating: {
    color: '#f2a65a',
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
  heroGenres: {
    color: 'rgba(255,255,255,0.6)',
    fontFamily: fonts.regular,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  heroButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  heroPlayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  heroPlayIcon: {
    color: '#ffffff',
    fontSize: 14,
  },
  heroPlayText: {
    color: '#ffffff',
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  heroInfoButton: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  heroInfoText: {
    color: '#ffffff',
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  heroPauseBadge: {
    position: 'absolute',
    top: -60,
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroPauseBadgeText: {
    color: '#ffffff',
    fontSize: 22,
  },
  heroDots: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: spacing.sm,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  heroDotActive: {
    backgroundColor: colors.accent,
    width: 18,
  },
  section: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.subtitle,
    fontSize: 20,
    color: colors.text,
    marginLeft: spacing.md,
    marginBottom: spacing.md,
  },
  listContainer: {
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
  },
  gridContainer: {
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.lg,
  },
  mediaCard: {
    width: 120,
    marginRight: spacing.md,
  },
  mediaImage: {
    width: 120,
    height: 180,
    borderRadius: radius.sm,
    backgroundColor: colors.bgCard,
  },
  mediaInfo: {
    marginTop: spacing.sm,
  },
  mediaTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 12,
    textAlign: 'center',
  },
  mediaYear: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.bgCard,
    marginTop: spacing.xs,
    overflow: 'hidden',
  },
  progressFill: {
    height: 3,
    backgroundColor: colors.accent,
  },
  libraryCard: {
    width: 130,
    marginRight: spacing.md,
    alignItems: 'center',
  },
  libraryImageWrap: {
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  libraryImageWrapSelected: {
    borderColor: colors.accent,
  },
  libraryImage: {
    width: 130,
    height: 80,
    borderRadius: radius.md,
    backgroundColor: colors.bgCard,
  },
  libraryImagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  libraryIconText: {
    color: colors.accent2,
    fontFamily: fonts.extraBold,
    fontSize: 24,
  },
  libraryName: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 13,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  libraryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    marginTop: 100,
    marginBottom: spacing.sm,
  },
  backText: {
    color: colors.accent2,
    fontFamily: fonts.semiBold,
    fontSize: 16,
  },
  emptyText: {
    color: colors.textFaint,
    fontFamily: fonts.medium,
    textAlign: 'center',
    marginVertical: spacing.lg,
    fontSize: 14,
  },
  });
}
