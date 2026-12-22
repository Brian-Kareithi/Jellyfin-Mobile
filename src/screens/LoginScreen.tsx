import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { jellyfinApi } from '../services/jellyfinApi';
import { useColors, spacing, radius, fonts, shadow, ThemeColors } from '../theme';

export default function LoginScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { serverUrl, setAccessToken, setUser } = useAuthStore();
  const router = useRouter();

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Error', 'Please enter username and password');
      return;
    }

    if (!serverUrl) {
      Alert.alert('Error', 'No server configured. Please go back and set up a server.');
      return;
    }

    setLoading(true);
    try {
      const response = await jellyfinApi.login(serverUrl, username, password);
      setAccessToken(response.AccessToken);
      setUser(response.User);
      router.replace('/home');
    } catch (error: any) {
      const status = error?.status || error?.response?.status;
      const body = error?.body || error?.response?.data?.Message || '';
      const url = error?.url || serverUrl;

      let message: string;
      if (status === 401) {
        message = 'Invalid username or password';
      } else if (status === 404) {
        message = `URL not found.\n\nThe server returned 404 at:\n${url}\n\nCheck that:\n1. The URL is correct (including any subpath like /jellyfin)\n2. The server version supports this endpoint`;
      } else {
        message = `${error?.message || error || 'Login failed'}`;
        if (status) message += ` (HTTP ${status})`;
        if (body) message += `\n\nServer response: ${body.substring(0, 300)}`;
      }
      Alert.alert('Login Failed', message);
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.replace('/server-setup');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TouchableOpacity onPress={handleBack} style={styles.backButton} activeOpacity={0.8}>
        <Text style={styles.backButtonText}>{'<'}</Text>
      </TouchableOpacity>

      <View style={styles.brand}>
        <Text style={styles.wordmark}>
          jellyfin<Text style={styles.wordmarkDot}>·</Text>mobile
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Sign In</Text>
        <View style={styles.serverChip}>
          <Text style={styles.serverChipText} numberOfLines={1}>{serverUrl}</Text>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Username"
          placeholderTextColor={colors.textFaint}
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={colors.textFaint}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          returnKeyType="go"
          onSubmitEditing={handleLogin}
        />

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Sign In</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.bg,
      justifyContent: 'center',
      padding: spacing.lg,
    },
    backButton: {
      position: 'absolute',
      top: spacing.xl,
      left: spacing.lg,
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.bgCard,
      justifyContent: 'center',
      alignItems: 'center',
      ...shadow.button,
    },
    backButtonText: {
      color: colors.text,
      fontFamily: fonts.bold,
      fontSize: 18,
    },
    brand: {
      alignItems: 'center',
      marginBottom: spacing.lg,
    },
    wordmark: {
      fontFamily: fonts.extraBold,
      fontSize: 24,
      color: colors.text,
      letterSpacing: 0.3,
    },
    wordmarkDot: {
      color: colors.accent,
    },
    card: {
      backgroundColor: colors.bgCard,
      borderRadius: radius.lg,
      padding: spacing.lg,
      ...shadow.card,
    },
    title: {
      fontFamily: fonts.extraBold,
      fontSize: 28,
      color: colors.text,
      marginBottom: spacing.sm,
      textAlign: 'center',
    },
    serverChip: {
      alignSelf: 'center',
      backgroundColor: colors.bg,
      borderRadius: radius.pill,
      paddingVertical: spacing.xs,
      paddingHorizontal: spacing.md,
      marginBottom: spacing.lg,
      maxWidth: '100%',
    },
    serverChipText: {
      fontFamily: fonts.medium,
      fontSize: 12,
      color: colors.textMuted,
    },
    input: {
      backgroundColor: colors.bg,
      borderRadius: radius.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      padding: spacing.md,
      color: colors.text,
      fontFamily: fonts.medium,
      fontSize: 16,
      marginBottom: spacing.md,
    },
    button: {
      backgroundColor: colors.accent,
      borderRadius: radius.pill,
      padding: spacing.md,
      alignItems: 'center',
      marginTop: spacing.xs,
      ...shadow.button,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    buttonText: {
      color: '#ffffff',
      fontFamily: fonts.bold,
      fontSize: 18,
    },
  });
}
