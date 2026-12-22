import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export type ThemeMode = 'light' | 'dark';

interface ThemeStore {
  mode: ThemeMode;
  load: () => Promise<void>;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

const STORAGE_KEY = 'themeMode';

export const useThemeStore = create<ThemeStore>((set, get) => ({
  mode: 'dark',

  load: async () => {
    try {
      const raw = await SecureStore.getItemAsync(STORAGE_KEY);
      if (raw === 'light' || raw === 'dark') set({ mode: raw });
    } catch {
      // ignore
    }
  },

  setMode: (mode) => {
    SecureStore.setItemAsync(STORAGE_KEY, mode).catch(() => {});
    set({ mode });
  },

  toggle: () => {
    get().setMode(get().mode === 'dark' ? 'light' : 'dark');
  },
}));
