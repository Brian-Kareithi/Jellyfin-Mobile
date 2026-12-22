import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../store/authStore';
import { useCastStore } from '../store/castStore';
import { jellyfinApi } from '../services/jellyfinApi';
import ActionSheet from './ActionSheet';
import CastSheet from './CastSheet';
import FallbackImage from './FallbackImage';
import { useColors, spacing, radius, fonts, shadow, ThemeColors } from '../theme';

export default function TopBar() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { target } = useCastStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [castOpen, setCastOpen] = useState(false);

  const isAdmin = !!user?.Policy?.IsAdministrator;

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          logout();
          router.replace('/server-setup');
        },
      },
    ]);
  };

  const menuItems = [
    ...(isAdmin ? [{ label: 'Dashboard', onPress: () => router.push('/dashboard') }] : []),
    { label: 'Quick Connect', onPress: () => router.push('/quick-connect') },
    { label: 'Select Server', onPress: () => router.push('/select-server') },
    { label: 'Sign Out', onPress: handleSignOut, destructive: true },
  ];

  const profileItems = [
    { label: 'Settings', onPress: () => router.push('/settings') },
    { label: 'Downloads', onPress: () => router.push('/downloads') },
    { label: 'Sign Out', onPress: handleSignOut, destructive: true },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea} pointerEvents="box-none">
      <View style={styles.bar}>
        <TouchableOpacity style={styles.iconButton} onPress={() => setMenuOpen(true)}>
          <Text style={styles.icon}>☰</Text>
        </TouchableOpacity>

        <View style={styles.right}>
          <TouchableOpacity style={styles.iconButton} onPress={() => setCastOpen(true)}>
            <Text style={[styles.icon, target && styles.iconActive]}>⇄</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/search')}>
            <Text style={styles.icon}>⚲</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.avatarButton} onPress={() => setProfileOpen(true)}>
            <FallbackImage
              uri={user?.PrimaryImageTag ? jellyfinApi.getUserImageUrl(user.Id) : null}
              label={user?.Name}
              style={styles.avatar}
              contentFit="cover"
            />
          </TouchableOpacity>
        </View>
      </View>

      {target && (
        <View style={styles.castBanner}>
          <Text style={styles.castBannerText}>Casting to {target.deviceName}</Text>
        </View>
      )}

      <ActionSheet visible={menuOpen} onClose={() => setMenuOpen(false)} title="Menu" items={menuItems} />
      <ActionSheet
        visible={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={user?.Name}
        items={profileItems}
      />
      <CastSheet visible={castOpen} onClose={() => setCastOpen(false)} />
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
  safeArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    height: 48,
    borderRadius: radius.pill,
    backgroundColor: colors.overlay,
    ...shadow.floating,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    color: colors.text,
    fontSize: 18,
  },
  iconActive: {
    color: colors.accent2,
  },
  avatarButton: {
    marginLeft: spacing.xs,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  avatarPlaceholder: {
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    color: colors.accent2,
    fontFamily: fonts.bold,
    fontSize: 14,
  },
  castBanner: {
    alignSelf: 'center',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  castBannerText: {
    color: '#ffffff',
    fontFamily: fonts.semiBold,
    fontSize: 12,
  },
  });
}
