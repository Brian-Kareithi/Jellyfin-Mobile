import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { useLibraryOrderStore, applyLibraryOrder } from '../store/libraryOrderStore';
import { useThemeStore, ThemeMode } from '../store/themeStore';
import { jellyfinApi } from '../services/jellyfinApi';
import { SystemInfo, UserDto, Library } from '../types/jellyfin';
import { useColors, spacing, radius, fonts, ThemeColors } from '../theme';
import FallbackImage from '../components/FallbackImage';
import SplashLoader from '../components/SplashLoader';

export default function SettingsScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const { user, serverUrl, logout } = useAuthStore();
  const { order, load: loadOrder, setOrder } = useLibraryOrderStore();
  const { mode, setMode } = useThemeStore();
  const [serverInfo, setServerInfo] = useState<SystemInfo | null>(null);
  const [userInfo, setUserInfo] = useState<UserDto | null>(null);
  const [libraries, setLibraries] = useState<Library[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadInfo();
  }, []);

  const loadInfo = async () => {
    setLoading(true);
    try {
      const [si, ui, libs] = await Promise.all([
        jellyfinApi.getServerInfo(),
        jellyfinApi.getCurrentUser(),
        jellyfinApi.getLibraries(),
        loadOrder(),
      ]);
      setServerInfo(si);
      setUserInfo(ui);
      setLibraries(libs);
    } catch {
      // silently fail - show what we have from store
    } finally {
      setLoading(false);
    }
  };

  const orderedLibraries = applyLibraryOrder(libraries, order);

  const moveLibrary = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedLibraries.length) return;
    const next = [...orderedLibraries];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    setOrder(next.map((lib) => lib.Id));
  };

  const handleChangeServer = () => {
    Alert.alert(
      'Change Server',
      'This will disconnect you from the current server.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: () => {
            logout();
            router.replace('/server-setup');
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: () => {
          logout();
          router.replace('/server-setup');
        },
      },
    ]);
  };

  if (loading) {
    return <SplashLoader />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>{'< Back'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={{ width: 50 }} />
      </View>

      {/* Server Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Server</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.dot} />
            <View style={styles.col}>
              <Text style={styles.cardTitle}>
                {serverInfo?.ServerName || 'Jellyfin Server'}
              </Text>
              <Text style={styles.cardSub}>
                v{serverInfo?.Version || '...'}
              </Text>
              <Text style={styles.cardSub} numberOfLines={1}>
                {serverUrl}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* User Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>User</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <FallbackImage
              uri={user?.PrimaryImageTag ? jellyfinApi.getUserImageUrl(user.Id) : null}
              label={user?.Name}
              style={styles.avatar}
              contentFit="cover"
            />
            <View style={styles.col}>
              <Text style={styles.cardTitle}>{user?.Name || 'Unknown'}</Text>
              {userInfo?.Policy?.IsAdministrator && (
                <Text style={styles.badge}>Administrator</Text>
              )}
              {userInfo?.LastActivityDate && (
                <Text style={styles.cardSub}>
                  Last active: {new Date(userInfo.LastActivityDate).toLocaleDateString()}
                </Text>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* Library Order Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Library Order</Text>
        <View style={styles.card}>
          {orderedLibraries.length === 0 ? (
            <Text style={styles.cardSub}>No libraries found</Text>
          ) : (
            orderedLibraries.map((lib, index) => (
              <View key={lib.Id}>
                {index > 0 && <View style={styles.divider} />}
                <View style={styles.libraryOrderRow}>
                  <Text style={styles.libraryOrderName} numberOfLines={1}>{lib.Name}</Text>
                  <View style={styles.libraryOrderButtons}>
                    <TouchableOpacity
                      style={styles.orderButton}
                      disabled={index === 0}
                      onPress={() => moveLibrary(index, -1)}
                    >
                      <Text style={[styles.orderButtonText, index === 0 && styles.orderButtonTextDisabled]}>▲</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.orderButton}
                      disabled={index === orderedLibraries.length - 1}
                      onPress={() => moveLibrary(index, 1)}
                    >
                      <Text
                        style={[
                          styles.orderButtonText,
                          index === orderedLibraries.length - 1 && styles.orderButtonTextDisabled,
                        ]}
                      >
                        ▼
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </View>

      {/* Appearance Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Appearance</Text>
        <View style={[styles.card, styles.segmentCard]}>
          {(['dark', 'light'] as ThemeMode[]).map((option) => {
            const active = mode === option;
            return (
              <TouchableOpacity
                key={option}
                style={[styles.segmentButton, active && styles.segmentButtonActive]}
                onPress={() => setMode(option)}
                activeOpacity={0.8}
              >
                <Text style={[styles.segmentButtonText, active && styles.segmentButtonTextActive]}>
                  {option === 'dark' ? 'Dark' : 'Light'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* About Section */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>About</Text>
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>App Version</Text>
            <Text style={styles.settingValue}>1.0.0</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Framework</Text>
            <Text style={styles.settingValue}>React Native (Expo)</Text>
          </View>
          {serverInfo?.OperatingSystem && (
            <>
              <View style={styles.divider} />
              <View style={styles.settingRow}>
                <Text style={styles.settingLabel}>Server OS</Text>
                <Text style={styles.settingValue} numberOfLines={1}>
                  {serverInfo.OperatingSystem}
                </Text>
              </View>
            </>
          )}
        </View>
      </View>

      {/* Actions */}
      <TouchableOpacity style={styles.actionButton} onPress={handleChangeServer} activeOpacity={0.8}>
        <Text style={styles.actionButtonText}>Change Server</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.actionButton, styles.logoutButton]}
        onPress={handleLogout}
        activeOpacity={0.8}
      >
        <Text style={[styles.actionButtonText, styles.logoutActionText]}>
          Logout
        </Text>
      </TouchableOpacity>

      <Text style={styles.footer}>
        JellyfinMobile is not affiliated with the Jellyfin project.{'\n'}Built by Brian.
      </Text>
    </ScrollView>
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
  },
  content: {
    paddingBottom: spacing.xl + spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    paddingTop: 60,
    backgroundColor: colors.bgElevated,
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
  section: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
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
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  col: {
    flex: 1,
    marginLeft: spacing.md,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.accent2,
  },
  cardTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 16,
  },
  cardSub: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    marginTop: 2,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    color: colors.accent2,
    fontFamily: fonts.extraBold,
    fontSize: 20,
  },
  badge: {
    color: colors.accent2,
    fontFamily: fonts.semiBold,
    fontSize: 12,
    marginTop: 2,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  settingLabel: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  settingValue: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  libraryOrderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  libraryOrderName: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 14,
  },
  libraryOrderButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  orderButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderButtonText: {
    color: colors.accent2,
    fontSize: 14,
  },
  orderButtonTextDisabled: {
    color: colors.textFaint,
  },
  actionButton: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  actionButtonText: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 16,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: colors.danger,
  },
  logoutActionText: {
    color: colors.accent2,
  },
  footer: {
    color: colors.textFaint,
    fontFamily: fonts.regular,
    fontSize: 12,
    textAlign: 'center',
    marginTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    lineHeight: 18,
  },
  segmentCard: {
    flexDirection: 'row',
    padding: spacing.xs,
    gap: spacing.xs,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  segmentButtonActive: {
    backgroundColor: colors.accent,
  },
  segmentButtonText: {
    color: colors.textMuted,
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
  segmentButtonTextActive: {
    color: '#ffffff',
  },
  });
}
