import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { jellyfinApi } from '../services/jellyfinApi';
import { SystemInfo, SessionInfo, UserDto } from '../types/jellyfin';
import { useColors, spacing, radius, fonts, ThemeColors } from '../theme';
import SplashLoader from '../components/SplashLoader';

export default function DashboardScreen() {
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [serverInfo, setServerInfo] = useState<SystemInfo | null>(null);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [users, setUsers] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      jellyfinApi.getServerInfo().catch(() => null),
      jellyfinApi.getAllSessions().catch(() => []),
      jellyfinApi.listUsers().catch(() => []),
    ]).then(([info, allSessions, allUsers]) => {
      setServerInfo(info);
      setSessions(allSessions);
      setUsers(allUsers);
      setLoading(false);
    });
  }, []);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>{'< Back'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <View style={{ width: 50 }} />
      </SafeAreaView>

      {loading ? (
        <SplashLoader />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Server</Text>
            <View style={styles.card}>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Name</Text>
                <Text style={styles.statValue}>{serverInfo?.ServerName || '—'}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Version</Text>
                <Text style={styles.statValue}>{serverInfo?.Version || '—'}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Operating System</Text>
                <Text style={styles.statValue}>{serverInfo?.OperatingSystem || '—'}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Users</Text>
                <Text style={styles.statValue}>{users.length}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Active Sessions ({sessions.length})</Text>
            {sessions.length === 0 ? (
              <Text style={styles.emptyText}>No active sessions</Text>
            ) : (
              sessions.map((session) => (
                <View key={session.Id} style={styles.card}>
                  <Text style={styles.sessionDevice}>{session.DeviceName}</Text>
                  <Text style={styles.sessionMeta}>
                    {session.UserName || 'Unknown user'} · {session.Client}
                  </Text>
                  {session.NowPlayingItem ? (
                    <Text style={styles.sessionPlaying}>▶ {session.NowPlayingItem.Name}</Text>
                  ) : null}
                </View>
              ))
            )}
          </View>
        </ScrollView>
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
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  backText: {
    color: colors.accent2,
    fontFamily: fonts.semiBold,
    fontSize: 16,
  },
  headerTitle: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
  },
  content: {
    padding: spacing.md,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontFamily: fonts.bold,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  statLabel: {
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
  statValue: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 13,
  },
  sessionDevice: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  sessionMeta: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 12,
    marginTop: 2,
  },
  sessionPlaying: {
    color: colors.accent2,
    fontFamily: fonts.medium,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  emptyText: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  });
}
