import { create } from 'zustand';

interface CastTarget {
  sessionId: string;
  deviceName: string;
}

interface CastStore {
  target: CastTarget | null;
  setTarget: (target: CastTarget | null) => void;
}

export const useCastStore = create<CastStore>((set) => ({
  target: null,
  setTarget: (target) => set({ target }),
}));
