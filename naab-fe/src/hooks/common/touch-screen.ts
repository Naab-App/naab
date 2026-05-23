import { useSyncExternalStore } from 'react';
import {
  type TouchScreenState,
  readTouchScreenSnapshot,
  subscribeTouchScreen,
  TOUCH_SCREEN_SERVER_SNAPSHOT
} from '@/utils/common/touch-screen';

export function useTouchScreen(): TouchScreenState {
  return useSyncExternalStore(
    subscribeTouchScreen,
    readTouchScreenSnapshot,
    () => TOUCH_SCREEN_SERVER_SNAPSHOT
  );
}
