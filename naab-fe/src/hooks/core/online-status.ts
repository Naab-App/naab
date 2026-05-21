import { useEffect, useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';
import {
  type ConnectionIssue,
  isBlockingConnectionIssue,
  useConnectionStore
} from '@/stores/connection';
import { isBrowserOffline } from '@/utils/common/network-status';

export { isBlockingConnectionIssue };

function getConnectionIssue(): ConnectionIssue {
  const storeIssue = useConnectionStore.getState().issue;
  if (storeIssue) return storeIssue;

  return isBrowserOffline() || !onlineManager.isOnline() ? 'offline' : null;
}

export function hasBlockingConnectionIssue(): boolean {
  return isBlockingConnectionIssue(getConnectionIssue());
}

function subscribeToConnectionIssue(onStoreChange: () => void) {
  const unsubscribeStore = useConnectionStore.subscribe(onStoreChange);
  const unsubscribeOnlineManager = onlineManager.subscribe(onStoreChange);
  const isBrowser = typeof window !== 'undefined';
  if (isBrowser) {
    window.addEventListener('online', onStoreChange);
    window.addEventListener('offline', onStoreChange);
  }

  return () => {
    unsubscribeStore();
    unsubscribeOnlineManager();
    if (isBrowser) {
      window.removeEventListener('online', onStoreChange);
      window.removeEventListener('offline', onStoreChange);
    }
  };
}

export function useConnectionIssue() {
  return useSyncExternalStore(
    subscribeToConnectionIssue,
    getConnectionIssue,
    () => null
  );
}

export function useHasConnectionIssue() {
  return isBlockingConnectionIssue(useConnectionIssue());
}

export function useOnlineStatus() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncOnlineStatus = () => {
      const isOnline = !isBrowserOffline();
      onlineManager.setOnline(isOnline);
      useConnectionStore.setState((state) =>
        !isOnline
          ? state.issue === 'offline'
            ? state
            : { issue: 'offline' }
          : state.issue === 'offline'
            ? { issue: null }
            : state
      );
    };
    syncOnlineStatus();
    window.addEventListener('online', syncOnlineStatus);
    window.addEventListener('offline', syncOnlineStatus);

    return () => {
      window.removeEventListener('online', syncOnlineStatus);
      window.removeEventListener('offline', syncOnlineStatus);
    };
  }, []);
}
