import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useColors, spacing, radius, fonts, shadow, ThemeColors } from '../theme';

const TABS = [
  { key: 'home', label: 'Home', icon: '⌂', route: '/home' as const },
  { key: 'downloads', label: 'Downloads', icon: '⬇', route: '/downloads' as const },
];

export default function BottomNav() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const pathname = usePathname();

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea} pointerEvents="box-none">
      <View style={styles.bar}>
        {TABS.map((tab) => {
          const active = pathname === tab.route;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.tab}
              onPress={() => router.push(tab.route)}
              activeOpacity={0.7}
            >
              <Text style={[styles.icon, active && styles.iconActive]}>{tab.icon}</Text>
              <Text style={[styles.label, active && styles.labelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    safeArea: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 10,
    },
    bar: {
      flexDirection: 'row',
      marginHorizontal: spacing.xl,
      marginBottom: spacing.sm,
      borderRadius: radius.pill,
      backgroundColor: colors.overlayStrong,
      paddingVertical: spacing.sm,
      ...shadow.floating,
    },
    tab: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
    },
    icon: {
      color: colors.textFaint,
      fontSize: 18,
    },
    iconActive: {
      color: colors.accent,
    },
    label: {
      color: colors.textFaint,
      fontFamily: fonts.semiBold,
      fontSize: 11,
    },
    labelActive: {
      color: colors.accent,
    },
  });
}
