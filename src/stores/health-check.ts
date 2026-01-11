import { create } from 'zustand';

interface HealthCheckState {
  isBackendDown: boolean;
  isChecking: boolean;
  isInitialCheckComplete: boolean;
  isUserRetrying: boolean;
  lastCheckTime: number | null;
  setBackendDown: (isDown: boolean) => void;
  setChecking: (isChecking: boolean) => void;
  setInitialCheckComplete: (isComplete: boolean) => void;
  setUserRetrying: (isRetrying: boolean) => void;
  setLastCheckTime: (time: number) => void;
}

export const useHealthCheckStore = create<HealthCheckState>((set) => ({
  isBackendDown: false,
  isChecking: false,
  isInitialCheckComplete: false,
  isUserRetrying: false,
  lastCheckTime: null,
  setBackendDown: (isDown) => set({ isBackendDown: isDown }),
  setChecking: (isChecking) => set({ isChecking }),
  setInitialCheckComplete: (isComplete) => set({ isInitialCheckComplete: isComplete }),
  setUserRetrying: (isRetrying) => set({ isUserRetrying: isRetrying }),
  setLastCheckTime: (time) => set({ lastCheckTime: time })
}));
