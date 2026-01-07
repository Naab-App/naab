import { create } from 'zustand';

interface HealthCheckState {
  isBackendDown: boolean;
  isChecking: boolean;
  lastCheckTime: number | null;
  setBackendDown: (isDown: boolean) => void;
  setChecking: (isChecking: boolean) => void;
  setLastCheckTime: (time: number) => void;
}

export const useHealthCheckStore = create<HealthCheckState>((set) => ({
  isBackendDown: false,
  isChecking: false,
  lastCheckTime: null,
  setBackendDown: (isDown) => set({ isBackendDown: isDown }),
  setChecking: (isChecking) => set({ isChecking }),
  setLastCheckTime: (time) => set({ lastCheckTime: time })
}));
