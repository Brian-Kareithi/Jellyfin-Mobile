import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useColors, spacing, fonts, ThemeColors } from '../theme';

interface Props {
  label?: string;
}

/** Branded stand-in for a bare spinner on full-page loading states. */
export default function SplashLoader({ label }: Props) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <Text style={styles.wordmark}>
        jellyfin<Text style={styles.wordmarkDot}>·</Text>mobile
      </Text>
      <ActivityIndicator color={colors.accent} style={styles.spinner} />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.bg,
    },
    wordmark: {
      fontFamily: fonts.extraBold,
      fontSize: 22,
      color: colors.text,
      marginBottom: spacing.lg,
      letterSpacing: 0.3,
    },
    wordmarkDot: {
      color: colors.accent,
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
}
