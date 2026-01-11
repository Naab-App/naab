import { create } from 'zustand';

interface HealthCheckState {
  isBackendDown: boolean;
  isChecking: boolean;
  isInitialCheckComplete: boolean;
  lastCheckTime: number | null;
  setBackendDown: (isDown: boolean) => void;
  setChecking: (isChecking: boolean) => void;
  setInitialCheckComplete: (isComplete: boolean) => void;
  setLastCheckTime: (time: number) => void;
}

export const useHealthCheckStore = create<HealthCheckState>((set) => ({
  isBackendDown: false,
  isChecking: false,
  isInitialCheckComplete: false,
  lastCheckTime: null,
  setBackendDown: (isDown) => set({ isBackendDown: isDown }),
  setChecking: (isChecking) => set({ isChecking }),
  setInitialCheckComplete: (isComplete) => set({ isInitialCheckComplete: isComplete }),
  setLastCheckTime: (time) => set({ lastCheckTime: time })
}));
