import { useEffect, useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';

export type ConnectionIssue = 'offline' | null;

export function getConnectionIssue(): ConnectionIssue {
  const navigatorOffline =
    typeof navigator !== 'undefined' && !navigator.onLine;

  return navigatorOffline || !onlineManager.isOnline() ? 'offline' : null;
}

export function useConnectionIssue() {
  return useSyncExternalStore(
    (onStoreChange) => onlineManager.subscribe(onStoreChange),
    getConnectionIssue,
    () => null
  );
}

export function useHasConnectionIssue() {
  return useConnectionIssue() !== null;
}

export function useOnlineStatus() {
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const updateOnlineStatus = () => {
      onlineManager.setOnline(navigator.onLine);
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
