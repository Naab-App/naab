import { useSyncExternalStore } from 'react';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  subscribeSystemReducedMotion,
  systemPrefersReducedMotion
} from '@/utils/common/reduced-motion';

function getServerReducedMotionSnapshot(): boolean {
  return false;
}

export function useSystemReducedMotionPreference(): boolean {
  return useSyncExternalStore(
    subscribeSystemReducedMotion,
    systemPrefersReducedMotion,
    getServerReducedMotionSnapshot
  );
}

export function useReducedMotionPreference(): boolean {
  const appReduceMotion = useUserPreferencesStore(
    (store) => store.appearance.reduceMotion
  );
  const systemReducedMotionPreference = useSystemReducedMotionPreference();

  return appReduceMotion || systemReducedMotionPreference;
}
