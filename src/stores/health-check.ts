import { create } from 'zustand';

interface HealthCheckState {
  isBackendDown: boolean;
  isChecking: boolean;
  isUserRetrying: boolean;
  lastCheckTime: number | null;
  setBackendDown: (isDown: boolean) => void;
  setChecking: (isChecking: boolean) => void;
  setUserRetrying: (isRetrying: boolean) => void;
  setLastCheckTime: (time: number) => void;
}

export const useHealthCheckStore = create<HealthCheckState>((set) => ({
  isBackendDown: false,
  isChecking: false,
  isUserRetrying: false,
  lastCheckTime: null,
  setBackendDown: (isDown) => set({ isBackendDown: isDown }),
  setChecking: (isChecking) => set({ isChecking }),
  setUserRetrying: (isRetrying) => set({ isUserRetrying: isRetrying }),
  setLastCheckTime: (time) => set({ lastCheckTime: time })
}));
