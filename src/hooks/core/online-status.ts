import { useEffect, useSyncExternalStore } from 'react';
import {
  isBlockingConnectionIssue,
  useConnectionStore,
  type ConnectionIssue
} from '@/stores/connection';
import { onlineManager } from '@tanstack/react-query';

export { isBlockingConnectionIssue };

export function getConnectionIssue(): ConnectionIssue {
  const storeIssue = useConnectionStore.getState().issue;
  if (storeIssue) {
    return storeIssue;
  }

  const navigatorOffline =
    typeof navigator !== 'undefined' && !navigator.onLine;

  return navigatorOffline || !onlineManager.isOnline() ? 'offline' : null;
}

export function hasBlockingConnectionIssue(): boolean {
  return isBlockingConnectionIssue(getConnectionIssue());
}

function subscribeToConnectionIssue(onStoreChange: () => void) {
  const unsubscribeStore = useConnectionStore.subscribe(onStoreChange);
  const unsubscribeOnlineManager = onlineManager.subscribe(onStoreChange);

  if (typeof window === 'undefined') {
    return () => {
      unsubscribeStore();
      unsubscribeOnlineManager();
    };
  }

  const handleBrowserOnlineStatus = () => {
    onStoreChange();
  };

  window.addEventListener('online', handleBrowserOnlineStatus);
  window.addEventListener('offline', handleBrowserOnlineStatus);

  return () => {
    unsubscribeStore();
    unsubscribeOnlineManager();
    window.removeEventListener('online', handleBrowserOnlineStatus);
    window.removeEventListener('offline', handleBrowserOnlineStatus);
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
    if (typeof window === 'undefined') {
      return;
    }

    const updateOnlineStatus = () => {
      const isOnline = navigator.onLine;

      onlineManager.setOnline(isOnline);
      useConnectionStore.setState((state) => {
        if (!isOnline) {
          return state.issue === 'offline' ? state : { issue: 'offline' };
        }

        return state.issue === 'offline' ? { issue: null } : state;
      });
    };

    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);
}
