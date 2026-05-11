import { create } from 'zustand';

interface AppUpdateState {
  currentVersion: string | null;
  isReloading: boolean;
  latestVersion: string | null;
  updateAvailable: boolean;
  markUpdateAvailable: (details?: {
    currentVersion?: string | null;
    latestVersion?: string | null;
  }) => void;
  setIsReloading: (isReloading: boolean) => void;
  setUpdateAvailable: (available: boolean) => void;
}

export const useAppUpdateStore = create<AppUpdateState>((set) => ({
  currentVersion: null,
  isReloading: false,
  latestVersion: null,
  updateAvailable: false,
  markUpdateAvailable: (details) =>
    set((state) => ({
      currentVersion: details?.currentVersion ?? state.currentVersion,
      isReloading: state.isReloading,
      latestVersion: details?.latestVersion ?? state.latestVersion,
      updateAvailable: true
    })),
  setIsReloading: (isReloading) =>
    set((state) =>
      state.isReloading === isReloading ? state : { isReloading }
    ),
  setUpdateAvailable: (available) =>
    set((state) =>
      state.updateAvailable === available
        ? state
        : {
            currentVersion: available ? state.currentVersion : null,
            isReloading: available ? state.isReloading : false,
            latestVersion: available ? state.latestVersion : null,
            updateAvailable: available
          }
    )
}));
