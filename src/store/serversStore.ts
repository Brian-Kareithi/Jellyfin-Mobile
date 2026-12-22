import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export interface KnownServer {
  url: string;
  name: string;
}

interface ServersStore {
  servers: KnownServer[];
  load: () => Promise<void>;
  remember: (server: KnownServer) => void;
  forget: (url: string) => void;
}

const STORAGE_KEY = 'knownServers';

function persist(servers: KnownServer[]) {
  SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(servers)).catch(() => {});
}

export const useServersStore = create<ServersStore>((set, get) => ({
  servers: [],

  load: async () => {
    try {
      const raw = await SecureStore.getItemAsync(STORAGE_KEY);
      if (raw) set({ servers: JSON.parse(raw) });
    } catch {
      // ignore corrupt/missing data
    }
  },

  remember: (server) => {
    const next = [...get().servers.filter((s) => s.url !== server.url), server];
    persist(next);
    set({ servers: next });
  },

  forget: (url) => {
    const next = get().servers.filter((s) => s.url !== url);
    persist(next);
    set({ servers: next });
  },
}));
