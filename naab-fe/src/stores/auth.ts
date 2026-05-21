import { create } from 'zustand';
import { setFieldIfChanged } from '@/stores/zustand-utils';

interface AuthState {
  isLoggingOut: boolean;
  setLoggingOut: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  isLoggingOut: false,
  setLoggingOut: (value) => setFieldIfChanged(set, 'isLoggingOut', value)
}));
