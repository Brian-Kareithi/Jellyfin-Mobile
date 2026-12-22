import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { useServersStore } from '../store/serversStore';
import { jellyfinApi } from '../services/jellyfinApi';
import { colors, spacing, radius, fonts } from '../theme';

type ConnectionState = 'idle' | 'checking' | 'success' | 'error';

export default function ServerSetupScreen() {
  const [serverUrl, setServerUrl] = useState('');
  const [state, setState] = useState<ConnectionState>('idle');
  const [serverName, setServerName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const { setServerUrl: saveServerUrl } = useAuthStore();
  const { remember } = useServersStore();
  const router = useRouter();

  const normalizeUrl = (input: string): string => {
    let url = input.trim();
    if (url.length === 0) return url;
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'http://' + url;
    }
    return url;
  };

  const handleConnect = async () => {
    const url = normalizeUrl(serverUrl);
    if (!url) {
      setState('error');
      setErrorMessage('Please enter a server URL.');
      return;
    }

    setState('checking');
    setErrorMessage('');

    try {
      const info = await jellyfinApi.testConnection(url);
      setServerName(info.ServerName);
      setState('success');
      saveServerUrl(url);
      remember({ url, name: info.ServerName });
      setTimeout(() => router.replace('/login'), 700);
    } catch (err: any) {
      setState('error');
      if (err?.message?.includes('Timed out')) {
        setErrorMessage(`Couldn't reach the server in time.\nCheck the address and your network connection.`);
      } else if (err?.status) {
        setErrorMessage(`Server responded with an error (HTTP ${err.status}).\nCheck the address and try again.`);
      } else {
        setErrorMessage(`Couldn't connect.\nCheck the address and your network connection.`);
      }
    }
  };

  const isChecking = state === 'checking';
  const isSuccess = state === 'success';
  const isError = state === 'error';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.backdropAccent} pointerEvents="none" />

      <View style={styles.brand}>
        <View style={styles.logoMark}>
          <Image source={require('../../assets/adaptive-icon.png')} style={styles.logoMarkImage} />
        </View>
        <Text style={styles.wordmark}>JellyfinMobile</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Connect to your server</Text>
        <Text style={styles.subtitle}>Enter your Jellyfin server address to get started</Text>

        <TextInput
          style={[styles.input, isError && styles.inputError, isSuccess && styles.inputSuccess]}
          placeholder="servername:8096 or 192.168.1.100:8096"
          placeholderTextColor={colors.textFaint}
          value={serverUrl}
          onChangeText={(text) => {
            setServerUrl(text);
            if (state !== 'idle') setState('idle');
          }}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          editable={!isChecking && !isSuccess}
          onSubmitEditing={handleConnect}
        />

        {isError && errorMessage ? (
          <Text style={styles.errorText}>{errorMessage}</Text>
        ) : null}

        <TouchableOpacity
          style={[
            styles.button,
            isSuccess && styles.buttonSuccess,
            (isChecking || isSuccess) && styles.buttonBusy,
          ]}
          onPress={handleConnect}
          disabled={isChecking || isSuccess}
          activeOpacity={0.85}
        >
          {isChecking ? (
            <>
              <ActivityIndicator color={colors.text} style={{ marginRight: spacing.sm }} />
              <Text style={styles.buttonText}>Connecting…</Text>
            </>
          ) : isSuccess ? (
            <Text style={[styles.buttonText, styles.buttonTextSuccess]}>✓ Connected to {serverName}</Text>
          ) : (
            <Text style={styles.buttonText}>Connect</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    padding: spacing.lg,
    overflow: 'hidden',
  },
  backdropAccent: {
    position: 'absolute',
    top: -140,
    alignSelf: 'center',
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: colors.bgElevated,
    opacity: 0.6,
  },
  brand: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  logoMark: {
    width: 96,
    height: 96,
    borderRadius: radius.lg,
    backgroundColor: colors.bgCard,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  logoMarkImage: {
    width: 68,
    height: 68,
  },
  wordmark: {
    fontFamily: fonts.extraBold,
    fontSize: 24,
    color: colors.text,
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: colors.text,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textMuted,
    marginBottom: spacing.lg,
    textAlign: 'center',
    lineHeight: 20,
  },
  input: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    padding: spacing.md,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
  },
  inputError: {
    borderColor: colors.danger,
  },
  inputSuccess: {
    borderColor: colors.success,
  },
  errorText: {
    fontFamily: fonts.medium,
    color: colors.danger,
    fontSize: 13,
    marginTop: spacing.sm,
    lineHeight: 18,
  },
  button: {
    flexDirection: 'row',
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  buttonSuccess: {
    backgroundColor: colors.success,
  },
  buttonBusy: {
    opacity: 0.9,
  },
  buttonText: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 17,
  },
  buttonTextSuccess: {
    color: colors.bg,
  },
});
