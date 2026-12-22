import React, { useEffect, useMemo, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { jellyfinApi } from '../services/jellyfinApi';
import { useCastStore } from '../store/castStore';
import { SessionInfo } from '../types/jellyfin';
import { useColors, spacing, radius, fonts, shadow, ThemeColors } from '../theme';

interface CastSheetProps {
  visible: boolean;
  onClose: () => void;
}

export default function CastSheet({ visible, onClose }: CastSheetProps) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const { target, setTarget } = useCastStore();

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    jellyfinApi
      .getControllableSessions()
      .then((all) => setSessions(all.filter((s) => s.SupportsRemoteControl && s.DeviceName)))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panelWrapper} onPress={(e) => e.stopPropagation()}>
          <SafeAreaView edges={['bottom']} style={styles.panel}>
            <View style={styles.header}>
              <Text style={styles.title}>Cast to device</Text>
              <Text style={styles.subtitle}>Send playback to another Jellyfin session</Text>
            </View>

            <TouchableOpacity
              style={styles.item}
              activeOpacity={0.7}
              onPress={() => {
                setTarget(null);
                onClose();
              }}
            >
              <Text style={styles.itemText}>This device</Text>
              {!target && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>

            {loading ? (
              <ActivityIndicator color={colors.accent2} style={{ marginVertical: spacing.lg }} />
            ) : sessions.length === 0 ? (
              <Text style={styles.emptyText}>No other devices found</Text>
            ) : (
              sessions.map((session) => (
                <TouchableOpacity
                  key={session.Id}
                  style={styles.item}
                  activeOpacity={0.7}
                  onPress={() => {
                    setTarget({ sessionId: session.Id, deviceName: session.DeviceName });
                    onClose();
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemText}>{session.DeviceName}</Text>
                    <Text style={styles.itemSub}>{session.Client}</Text>
                  </View>
                  {target?.sessionId === session.Id && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
              ))
            )}
          </SafeAreaView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  panelWrapper: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  panel: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    overflow: 'hidden',
    maxHeight: 420,
    ...shadow.floating,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  subtitle: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    marginTop: 2,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemText: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  itemSub: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 12,
    marginTop: 2,
  },
  checkmark: {
    color: colors.accent2,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  emptyText: {
    color: colors.textFaint,
    fontFamily: fonts.medium,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  });
}
