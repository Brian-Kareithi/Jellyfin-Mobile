import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { Library } from '../types/jellyfin';

const STORAGE_KEY = 'libraryOrder';

interface LibraryOrderStore {
  order: string[];
  load: () => Promise<void>;
  setOrder: (order: string[]) => void;
}

export const useLibraryOrderStore = create<LibraryOrderStore>((set) => ({
  order: [],

  load: async () => {
    try {
      const raw = await SecureStore.getItemAsync(STORAGE_KEY);
      if (raw) set({ order: JSON.parse(raw) });
    } catch {
      // ignore
    }
  },

  setOrder: (order) => {
    SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(order)).catch(() => {});
    set({ order });
  },
}));

export function applyLibraryOrder(libraries: Library[], order: string[]): Library[] {
  if (order.length === 0) return libraries;
  const byId = new Map(libraries.map((lib) => [lib.Id, lib]));
  const ordered: Library[] = [];
  for (const id of order) {
    const lib = byId.get(id);
    if (lib) {
      ordered.push(lib);
      byId.delete(id);
    }
  }
  return [...ordered, ...byId.values()];
}
