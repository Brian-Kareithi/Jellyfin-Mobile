import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { jellyfinApi } from '../services/jellyfinApi';
import { MediaItem } from '../types/jellyfin';
import { useColors, spacing, radius, typography, fonts, formatRuntime, ThemeColors } from '../theme';
import { useCastStore } from '../store/castStore';
import { useDownloadStore } from '../store/downloadStore';
import { startDownload, cancelDownload, deleteDownload } from '../services/downloadManager';
import FallbackImage from '../components/FallbackImage';
import SplashLoader from '../components/SplashLoader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HERO_HEIGHT = SCREEN_WIDTH * 0.65;

function backdropImageUrl(item: MediaItem): string {
  const hasBackdrop = (item.BackdropImageTags && item.BackdropImageTags.length > 0) || !!item.ImageTags?.Backdrop;
  return jellyfinApi.getImageUrl(item.Id, hasBackdrop ? 'Backdrop' : 'Primary');
}

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [item, setItem] = useState<MediaItem | null>(null);
  const [seasons, setSeasons] = useState<MediaItem[]>([]);
  const [selectedSeason, setSelectedSeason] = useState<MediaItem | null>(null);
  const [episodes, setEpisodes] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingEpisodes, setLoadingEpisodes] = useState(false);
  const castTarget = useCastStore((s) => s.target);
  const downloads = useDownloadStore((s) => s.downloads);

  const loadEpisodes = useCallback(async (seriesId: string, season: MediaItem) => {
    setLoadingEpisodes(true);
    try {
      const eps = await jellyfinApi.getEpisodes(seriesId, season.Id);
      setEpisodes(eps);
    } catch {
      setEpisodes([]);
    } finally {
      setLoadingEpisodes(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await jellyfinApi.getItem(id);
        if (cancelled) return;
        setItem(data);

        if (data.Type === 'Series') {
          const seasonList = await jellyfinApi.getSeasons(data.Id);
          if (cancelled) return;
          setSeasons(seasonList);
          const first = seasonList[0];
          if (first) {
            setSelectedSeason(first);
            await loadEpisodes(data.Id, first);
          }
        }
      } catch {
        setItem(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, loadEpisodes]);

  const handleSeasonSelect = async (season: MediaItem) => {
    if (!item) return;
    setSelectedSeason(season);
    await loadEpisodes(item.Id, season);
  };

  const handlePlay = (playItem: MediaItem) => {
    if (castTarget) {
      jellyfinApi.playOnSession(castTarget.sessionId, playItem.Id).catch(() => {});
      return;
    }
    router.push(`/player/${playItem.Id}`);
  };

  const getDownloadRecord = (itemId: string) => downloads.find((d) => d.id === itemId);

  const handleDownloadToggle = (downloadItem: MediaItem) => {
    const record = getDownloadRecord(downloadItem.Id);
    if (!record) {
      startDownload(downloadItem);
    } else if (record.status === 'downloading') {
      cancelDownload(downloadItem.Id);
    } else if (record.status === 'error') {
      deleteDownload(downloadItem.Id);
      startDownload(downloadItem);
    } else {
      deleteDownload(downloadItem.Id);
    }
  };

  if (loading) {
    return <SplashLoader />;
  }

  if (!item) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Couldn't load this title.</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
          <Text style={styles.backLinkText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const resumeTicks = item.UserData?.PlaybackPositionTicks || 0;
  const isResumable = resumeTicks > 0;
  const isPlayable = item.Type === 'Movie' || item.Type === 'Episode';
  const metaParts = [
    item.ProductionYear ? String(item.ProductionYear) : null,
    formatRuntime(item.RunTimeTicks) || null,
    item.OfficialRating || null,
  ].filter(Boolean);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <FallbackImage
            uri={backdropImageUrl(item)}
            label={item.Name}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200}
          />
          <SafeAreaView edges={['top']} style={styles.heroTopBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.circleButton}>
              <Text style={styles.circleButtonText}>{'<'}</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>{item.Name}</Text>
          {item.Type === 'Episode' && item.SeriesName ? (
            <Text style={styles.subtitle}>
              {item.SeriesName}
              {item.SeasonNumber != null && item.IndexNumber != null
                ? ` · S${item.SeasonNumber}:E${item.IndexNumber}`
                : ''}
            </Text>
          ) : null}

          {metaParts.length > 0 && (
            <View style={styles.metaRow}>
              {metaParts.map((m, i) => (
                <React.Fragment key={m}>
                  {i > 0 && <Text style={styles.metaDot}>•</Text>}
                  <Text style={styles.metaText}>{m}</Text>
                </React.Fragment>
              ))}
              {item.CommunityRating ? (
                <>
                  <Text style={styles.metaDot}>•</Text>
                  <Text style={styles.ratingText}>★ {item.CommunityRating.toFixed(1)}</Text>
                </>
              ) : null}
            </View>
          )}

          {item.Genres && item.Genres.length > 0 && (
            <Text style={styles.genres}>{item.Genres.join(' · ')}</Text>
          )}

          {isPlayable && (
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.playButton} onPress={() => handlePlay(item)} activeOpacity={0.85}>
                <Text style={styles.playButtonIcon}>▶</Text>
                <Text style={styles.playButtonText}>{isResumable ? 'Resume' : 'Play'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.downloadButton}
                onPress={() => handleDownloadToggle(item)}
                activeOpacity={0.85}
              >
                {(() => {
                  const record = getDownloadRecord(item.Id);
                  if (record?.status === 'downloading') {
                    return <Text style={styles.downloadButtonIcon}>{Math.round(record.progress * 100)}%</Text>;
                  }
                  if (record?.status === 'completed') {
                    return <Text style={styles.downloadButtonIcon}>✓</Text>;
                  }
                  if (record?.status === 'error') {
                    return <Text style={styles.downloadButtonIcon}>⟳</Text>;
                  }
                  return <Text style={styles.downloadButtonIcon}>⬇</Text>;
                })()}
              </TouchableOpacity>
            </View>
          )}

          {item.Overview ? <Text style={styles.overview}>{item.Overview}</Text> : null}

          {item.People && item.People.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Cast</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {item.People.filter((p) => p.Type === 'Actor').slice(0, 15).map((person) => (
                  <View key={person.Name} style={styles.castCard}>
                    <FallbackImage
                      uri={person.PrimaryImageTag ? jellyfinApi.getImageUrl(person.Id, 'Primary') : null}
                      label={person.Name}
                      style={styles.castImage}
                      contentFit="cover"
                    />
                    <Text style={styles.castName} numberOfLines={1}>{person.Name}</Text>
                    {person.Role ? (
                      <Text style={styles.castRole} numberOfLines={1}>{person.Role}</Text>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {item.Type === 'Series' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Episodes</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.seasonTabs}>
                {seasons.map((season) => {
                  const selected = selectedSeason?.Id === season.Id;
                  return (
                    <TouchableOpacity
                      key={season.Id}
                      style={[styles.seasonTab, selected && styles.seasonTabSelected]}
                      onPress={() => handleSeasonSelect(season)}
                    >
                      <Text style={[styles.seasonTabText, selected && styles.seasonTabTextSelected]}>
                        {season.Name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {loadingEpisodes ? (
                <ActivityIndicator color={colors.accent} style={{ marginTop: spacing.lg }} />
              ) : (
                <View style={styles.episodeList}>
                  {episodes.map((ep) => {
                    const epRecord = getDownloadRecord(ep.Id);
                    return (
                      <TouchableOpacity
                        key={ep.Id}
                        style={styles.episodeRow}
                        onPress={() => router.push(`/item/${ep.Id}`)}
                        activeOpacity={0.7}
                      >
                        <FallbackImage
                          uri={jellyfinApi.getImageUrl(ep.Id, 'Primary')}
                          label={ep.Name}
                          style={styles.episodeThumb}
                          contentFit="cover"
                        />
                        <View style={styles.episodeInfo}>
                          <Text style={styles.episodeTitle} numberOfLines={1}>
                            {ep.IndexNumber != null ? `${ep.IndexNumber}. ` : ''}
                            {ep.Name}
                          </Text>
                          {ep.Overview ? (
                            <Text style={styles.episodeOverview} numberOfLines={2}>
                              {ep.Overview}
                            </Text>
                          ) : null}
                        </View>
                        <TouchableOpacity
                          style={styles.episodeDownloadButton}
                          onPress={(e) => {
                            e.stopPropagation();
                            handleDownloadToggle(ep);
                          }}
                        >
                          <Text style={styles.episodeDownloadIcon}>
                            {epRecord?.status === 'downloading'
                              ? `${Math.round(epRecord.progress * 100)}%`
                              : epRecord?.status === 'completed'
                              ? '✓'
                              : '⬇'}
                          </Text>
                        </TouchableOpacity>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  errorText: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    textAlign: 'center',
  },
  backLink: {
    marginTop: spacing.md,
  },
  backLinkText: {
    color: colors.accent2,
    fontFamily: fonts.semiBold,
    fontSize: 16,
  },
  hero: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
    backgroundColor: colors.bgElevated,
  },
  heroTopBar: {
    paddingHorizontal: spacing.md,
  },
  circleButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  circleButtonText: {
    color: '#ffffff',
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  content: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  title: {
    ...typography.display,
    color: colors.text,
  },
  subtitle: {
    ...typography.subtitle,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    flexWrap: 'wrap',
  },
  metaText: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  metaDot: {
    color: colors.textFaint,
    marginHorizontal: spacing.sm,
  },
  ratingText: {
    color: colors.accent2,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  genres: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 13,
    marginTop: spacing.xs,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  playButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  downloadButton: {
    width: 48,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.bgCard,
    justifyContent: 'center',
    alignItems: 'center',
  },
  downloadButtonIcon: {
    color: colors.accent2,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  playButtonIcon: {
    color: '#ffffff',
    fontSize: 16,
  },
  playButtonText: {
    color: '#ffffff',
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  overview: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    marginTop: spacing.lg,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.text,
    marginBottom: spacing.md,
  },
  castCard: {
    width: 90,
    marginRight: spacing.md,
  },
  castImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: colors.bgCard,
  },
  castImagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  castInitial: {
    color: colors.textMuted,
    fontFamily: fonts.bold,
    fontSize: 28,
  },
  castName: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  castRole: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 11,
    textAlign: 'center',
  },
  seasonTabs: {
    marginBottom: spacing.md,
  },
  seasonTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.bgCard,
    marginRight: spacing.sm,
  },
  seasonTabSelected: {
    backgroundColor: colors.accent,
  },
  seasonTabText: {
    color: colors.textMuted,
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
  seasonTabTextSelected: {
    color: '#ffffff',
  },
  episodeList: {
    gap: spacing.md,
  },
  episodeRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  episodeThumb: {
    width: 140,
    height: 80,
    borderRadius: radius.sm,
    backgroundColor: colors.bgCard,
  },
  episodeInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  episodeDownloadButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgCard,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  episodeDownloadIcon: {
    color: colors.accent2,
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  episodeTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  episodeOverview: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 12,
    marginTop: spacing.xs,
    lineHeight: 16,
  },
  });
}
