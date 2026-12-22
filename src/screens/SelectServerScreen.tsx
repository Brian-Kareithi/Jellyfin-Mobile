import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useServersStore, KnownServer } from '../store/serversStore';
import { useAuthStore } from '../store/authStore';
import { colors, spacing, radius, fonts } from '../theme';

export default function SelectServerScreen() {
  const router = useRouter();
  const { servers, load, forget } = useServersStore();
  const { serverUrl, logout, setServerUrl } = useAuthStore();

  useEffect(() => {
    load();
  }, [load]);

  const handleSelect = (server: KnownServer) => {
    if (server.url === serverUrl) {
      router.back();
      return;
    }
    logout();
    setServerUrl(server.url);
    router.replace('/login');
  };

  const handleForget = (server: KnownServer) => {
    Alert.alert('Remove server', `Remove "${server.name}" from your list?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => forget(server.url) },
    ]);
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>{'< Back'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Server</Text>
        <View style={{ width: 50 }} />
      </SafeAreaView>

      <FlatList
        data={servers}
        keyExtractor={(s) => s.url}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const isCurrent = item.url === serverUrl;
          return (
            <TouchableOpacity
              style={[styles.row, isCurrent && styles.rowActive]}
              onPress={() => handleSelect(item)}
              onLongPress={() => handleForget(item)}
              activeOpacity={0.7}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{item.name}</Text>
                <Text style={styles.rowSub} numberOfLines={1}>{item.url}</Text>
              </View>
              {isCurrent && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={<Text style={styles.emptyText}>No saved servers yet</Text>}
      />

      <TouchableOpacity style={styles.addButton} onPress={() => router.push('/server-setup')}>
        <Text style={styles.addButtonText}>+ Add Server</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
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
  listContent: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  rowActive: {
    borderColor: colors.accent,
  },
  rowTitle: {
    color: colors.text,
    fontFamily: fonts.semiBold,
    fontSize: 15,
  },
  rowSub: {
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
    fontFamily: fonts.regular,
    fontSize: 14,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
  addButton: {
    margin: spacing.md,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    padding: spacing.md,
    alignItems: 'center',
  },
  addButtonText: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 16,
  },
});
