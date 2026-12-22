import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { jellyfinApi } from '../services/jellyfinApi';
import { useColors, spacing, radius, fonts, ThemeColors } from '../theme';

type Status = 'idle' | 'loading' | 'success' | 'error';

export default function QuickConnectScreen() {
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  const handleAuthorize = async () => {
    if (!code.trim()) return;
    setStatus('loading');
    setMessage('');
    try {
      const ok = await jellyfinApi.quickConnectAuthorize(code.trim());
      if (ok) {
        setStatus('success');
        setMessage('Device authorized! It should sign in automatically.');
      } else {
        setStatus('error');
        setMessage('That code was not accepted. Check it and try again.');
      }
    } catch {
      setStatus('error');
      setMessage('Could not reach the server to authorize this code.');
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>{'< Back'}</Text>
        </TouchableOpacity>
      </SafeAreaView>

      <View style={styles.content}>
        <Text style={styles.title}>Quick Connect</Text>
        <Text style={styles.subtitle}>
          Enter the code shown on the device you want to sign in, and approve it here.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="XXXXXX"
          placeholderTextColor={colors.textFaint}
          value={code}
          onChangeText={(t) => {
            setCode(t.toUpperCase());
            setStatus('idle');
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={8}
        />

        {message ? (
          <Text style={[styles.message, status === 'error' && styles.messageError]}>{message}</Text>
        ) : null}

        <TouchableOpacity
          style={styles.button}
          onPress={handleAuthorize}
          disabled={status === 'loading' || !code.trim()}
        >
          {status === 'loading' ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Authorize device</Text>
          )}
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  backText: {
    color: colors.accent2,
    fontFamily: fonts.semiBold,
    fontSize: 16,
  },
  content: {
    padding: spacing.lg,
    marginTop: spacing.xl,
  },
  title: {
    fontFamily: fonts.extraBold,
    fontSize: 26,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  input: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 24,
    letterSpacing: 6,
    textAlign: 'center',
  },
  message: {
    color: colors.success,
    fontFamily: fonts.medium,
    fontSize: 13,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  messageError: {
    color: colors.danger,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  buttonText: {
    color: '#ffffff',
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  });
}
