import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useDownloadStore } from '../store/downloadStore';
import { cancelDownload, deleteDownload } from '../services/downloadManager';
import { jellyfinApi } from '../services/jellyfinApi';
import { DownloadRecord } from '../types/jellyfin';
import { useColors, spacing, radius, fonts, ThemeColors } from '../theme';
import TopBar from '../components/TopBar';
import BottomNav from '../components/BottomNav';
import FallbackImage from '../components/FallbackImage';

function formatBytes(bytes?: number): string {
  if (!bytes) return '';
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) return `${mb.toFixed(0)} MB`;
  return `${(mb / 1024).toFixed(1)} GB`;
}

export default function DownloadsScreen() {
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const downloads = useDownloadStore((s) => s.downloads).sort((a, b) => b.createdAt - a.createdAt);

  const handleDelete = (item: DownloadRecord) => {
    Alert.alert('Delete download', `Remove "${item.title}" from your device?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDownload(item.id) },
    ]);
  };

  const handleCancel = (item: DownloadRecord) => {
    Alert.alert('Cancel download', `Stop downloading "${item.title}"?`, [
      { text: 'Keep downloading', style: 'cancel' },
      { text: 'Cancel download', style: 'destructive', onPress: () => cancelDownload(item.id) },
    ]);
  };

  const renderItem = ({ item }: { item: DownloadRecord }) => (
    <View style={styles.row}>
      <FallbackImage
        uri={jellyfinApi.getImageUrl(item.id, 'Primary')}
        label={item.title}
        style={styles.thumb}
        contentFit="cover"
      />
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
        {item.subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>{item.subtitle}</Text>
        ) : null}
        {item.status === 'downloading' && (
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(item.progress * 100)}%` }]} />
          </View>
        )}
        <Text style={styles.statusText}>
          {item.status === 'downloading' && `Downloading… ${Math.round(item.progress * 100)}%`}
          {item.status === 'completed' && `Downloaded${item.totalBytes ? ` · ${formatBytes(item.totalBytes)}` : ''}`}
          {item.status === 'error' && 'Download failed'}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.actionButton}
        onPress={() => (item.status === 'downloading' ? handleCancel(item) : handleDelete(item))}
      >
        <Text style={styles.actionButtonText}>
          {item.status === 'downloading' ? 'Cancel' : 'Delete'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <TopBar />
      <FlatList
        data={downloads}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No downloads yet</Text>
            <Text style={styles.emptyText}>
              Download a movie or episode to watch it without a connection.
            </Text>
          </View>
        }
      />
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
  listContent: {
    paddingTop: 110,
    paddingBottom: 120,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.sm,
    alignItems: 'center',
    gap: spacing.md,
  },
  thumb: {
    width: 70,
    height: 100,
    borderRadius: radius.sm,
    backgroundColor: colors.bgElevated,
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
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    marginTop: 2,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.bgElevated,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: 4,
    backgroundColor: colors.accent,
  },
  statusText: {
    color: colors.textFaint,
    fontFamily: fonts.medium,
    fontSize: 11,
    marginTop: spacing.xs,
  },
  actionButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  actionButtonText: {
    color: colors.accent2,
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
  emptyState: {
    marginTop: spacing.xl * 2,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    marginBottom: spacing.sm,
  },
  emptyText: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 13,
    textAlign: 'center',
  },
  });
}
