import { create } from 'zustand';
import { Directory, File, Paths } from 'expo-file-system';
import { DownloadRecord } from '../types/jellyfin';

export const DOWNLOADS_DIR = new Directory(Paths.document, 'downloads');
const INDEX_FILE = new File(Paths.document, 'downloads-index.json');

function persistIndex(downloads: DownloadRecord[]) {
  try {
    INDEX_FILE.write(JSON.stringify(downloads));
  } catch {
    // best-effort persistence; losing the index just means downloads won't survive a restart
  }
}

function loadIndex(): DownloadRecord[] {
  try {
    if (!INDEX_FILE.exists) return [];
    return JSON.parse(INDEX_FILE.textSync());
  } catch {
    return [];
  }
}

interface DownloadStore {
  downloads: DownloadRecord[];
  tasks: Record<string, { cancel: () => void }>;
  hydrate: () => void;
  upsert: (record: DownloadRecord) => void;
  remove: (id: string) => void;
  setTask: (id: string, task: { cancel: () => void }) => void;
  getTask: (id: string) => { cancel: () => void } | undefined;
  clearTask: (id: string) => void;
}

export const useDownloadStore = create<DownloadStore>((set, get) => ({
  downloads: [],
  tasks: {},

  hydrate: () => {
    if (!DOWNLOADS_DIR.exists) {
      DOWNLOADS_DIR.create({ intermediates: true });
    }
    set({ downloads: loadIndex() });
  },

  upsert: (record) => {
    set((state) => {
      const next = [...state.downloads.filter((d) => d.id !== record.id), record];
      persistIndex(next);
      return { downloads: next };
    });
  },

  remove: (id) => {
    set((state) => {
      const next = state.downloads.filter((d) => d.id !== id);
      persistIndex(next);
      return { downloads: next };
    });
  },

  setTask: (id, task) => {
    set((state) => ({ tasks: { ...state.tasks, [id]: task } }));
  },

  getTask: (id) => get().tasks[id],

  clearTask: (id) => {
    set((state) => {
      const next = { ...state.tasks };
      delete next[id];
      return { tasks: next };
    });
  },
}));
