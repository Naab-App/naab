import { useSyncExternalStore } from 'react';
import {
  type TouchScreenState,
  detectTouchScreen
} from '@/utils/common/touch-screen';

const SERVER_TOUCH_SCREEN_STATE: TouchScreenState = {
  isPrimaryTouch: false,
  hasTouchCapability: false
};

const TOUCH_SCREEN_MEDIA_QUERIES = [
  '(pointer: coarse)',
  '(hover: none)',
  '(any-pointer: coarse)'
] as const;

let cachedTouchScreenSnapshot: TouchScreenState = SERVER_TOUCH_SCREEN_STATE;
const listeners = new Set<() => void>();
let mediaQueries: MediaQueryList[] | null = null;

function getTouchScreenSnapshot(): TouchScreenState {
  const next = detectTouchScreen();
  if (
    cachedTouchScreenSnapshot.isPrimaryTouch === next.isPrimaryTouch &&
    cachedTouchScreenSnapshot.hasTouchCapability === next.hasTouchCapability
  ) {
    return cachedTouchScreenSnapshot;
  }
  cachedTouchScreenSnapshot = next;

  return cachedTouchScreenSnapshot;
}

function notifyTouchScreenListeners() {
  const previousSnapshot = cachedTouchScreenSnapshot;
  getTouchScreenSnapshot();
  if (previousSnapshot === cachedTouchScreenSnapshot) return;
  listeners.forEach((listener) => listener());
}

function startTouchScreenListening() {
  if (
    mediaQueries !== null ||
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return;
  }

  mediaQueries = TOUCH_SCREEN_MEDIA_QUERIES.map((query) =>
    window.matchMedia(query)
  );
  mediaQueries.forEach((mediaQuery) =>
    mediaQuery.addEventListener('change', notifyTouchScreenListeners)
  );
}

function stopTouchScreenListening() {
  if (mediaQueries === null) return;

  mediaQueries.forEach((mediaQuery) =>
    mediaQuery.removeEventListener('change', notifyTouchScreenListeners)
  );
  mediaQueries = null;
}

function subscribeTouchScreen(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  startTouchScreenListening();

  return () => {
    listeners.delete(onStoreChange);
    if (listeners.size === 0) {
      stopTouchScreenListening();
    }
  };
}

export function useTouchScreen(): TouchScreenState {
  return useSyncExternalStore(
    subscribeTouchScreen,
    getTouchScreenSnapshot,
    () => SERVER_TOUCH_SCREEN_STATE
  );
}
