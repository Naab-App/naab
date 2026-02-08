import { create } from 'zustand';

interface AppUpdateState {
  updateAvailable: boolean;
  setUpdateAvailable: (available: boolean) => void;
}

export const useAppUpdateStore = create<AppUpdateState>((set) => ({
  updateAvailable: false,
  setUpdateAvailable: (available) => set({ updateAvailable: available })
}));
