import React from 'react';
import { View, Text, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { colors, spacing, fonts, radius } from '../theme';

interface Props {
  label?: string;
}

/** Branded stand-in for a bare spinner on full-page loading states. */
export default function SplashLoader({ label }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.mark}>
        <Image source={require('../../assets/adaptive-icon.png')} style={styles.markImage} />
      </View>
      <ActivityIndicator color={colors.accent2} style={styles.spinner} />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
  },
  mark: {
    width: 88,
    height: 88,
    borderRadius: radius.lg,
    backgroundColor: colors.bgCard,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  markImage: {
    width: 60,
    height: 60,
  },
  spinner: {
    marginTop: spacing.xs,
  },
  label: {
    marginTop: spacing.md,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 13,
  },
});
