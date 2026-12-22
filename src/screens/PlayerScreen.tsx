import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, StatusBar } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEventListener } from 'expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { jellyfinApi } from '../services/jellyfinApi';
import { MediaItem } from '../types/jellyfin';
import { colors, spacing, fonts } from '../theme';
import { getLocalPlaybackUri } from '../services/downloadManager';

const TICKS_PER_SECOND = 10000000;
const PROGRESS_REPORT_INTERVAL_SECONDS = 10;

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [item, setItem] = useState<MediaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasStartedReporting = useRef(false);

  const streamUrl = getLocalPlaybackUri(id) || jellyfinApi.getStreamUrl(id);

  const player = useVideoPlayer(streamUrl, (p) => {
    p.play();
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await jellyfinApi.getItem(id);
        if (cancelled) return;
        setItem(data);
        const resumeTicks = data.UserData?.PlaybackPositionTicks || 0;
        if (resumeTicks > 0) {
          player.currentTime = resumeTicks / TICKS_PER_SECOND;
        }
      } catch {
        if (!cancelled) setError('Could not load title information.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, player]);

  useEventListener(player, 'statusChange', ({ status, error: playerError }) => {
    if (status === 'error' && playerError) {
      setError(playerError.message || 'Playback failed.');
    }
  });

  useEffect(() => {
    player.timeUpdateEventInterval = PROGRESS_REPORT_INTERVAL_SECONDS;
  }, [player]);

  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (!hasStartedReporting.current) {
      hasStartedReporting.current = true;
      jellyfinApi.reportPlaybackStart(id);
    }
    jellyfinApi.reportPlaybackProgress(id, Math.round(currentTime * TICKS_PER_SECOND), !player.playing);
  });

  useEffect(() => {
    return () => {
      jellyfinApi.reportPlaybackStopped(id, Math.round(player.currentTime * TICKS_PER_SECOND));
    };
  }, [id, player]);

  const handleClose = () => {
    router.back();
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden />
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        nativeControls
        contentFit="contain"
        fullscreenOptions={{ enable: false }}
      />

      {loading && (
        <View style={styles.overlay} pointerEvents="none">
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      )}

      {error && (
        <View style={styles.overlay}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={handleClose} style={styles.errorButton}>
            <Text style={styles.errorButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      )}

      <SafeAreaView style={styles.closeBar} pointerEvents="box-none">
        <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
        {item ? <Text style={styles.titleText} numberOfLines={1}>{item.Name}</Text> : null}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.pureBlack,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: spacing.lg,
  },
  errorText: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  errorButton: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  errorButtonText: {
    color: colors.text,
    fontFamily: fonts.bold,
  },
  closeBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: colors.text,
    fontSize: 18,
  },
  titleText: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
    flex: 1,
  },
});
