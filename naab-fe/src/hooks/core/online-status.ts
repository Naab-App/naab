import { useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';
import {
  type ConnectionIssue,
  isBlockingConnectionIssue,
  useConnectionStore
} from '@/stores/connection';
import { isBrowserOffline } from '@/utils/common/network-status';

export { isBlockingConnectionIssue };

function syncConnectionFromBrowser() {
  const isOnline = !isBrowserOffline();
  onlineManager.setOnline(isOnline);
  useConnectionStore.getState().setIssue(isOnline ? null : 'offline');
}

function getConnectionIssue(): ConnectionIssue {
  const storeIssue = useConnectionStore.getState().issue;
  if (storeIssue) return storeIssue;

  return isBrowserOffline() || !onlineManager.isOnline() ? 'offline' : null;
}

export function hasBlockingConnectionIssue(): boolean {
  return isBlockingConnectionIssue(getConnectionIssue());
}

let browserSyncSubscriberCount = 0;

function subscribeToConnectionIssue(onStoreChange: () => void) {
  const unsubscribeStore = useConnectionStore.subscribe(onStoreChange);
  const unsubscribeOnlineManager = onlineManager.subscribe(onStoreChange);

  if (typeof window !== 'undefined') {
    if (browserSyncSubscriberCount === 0) {
      syncConnectionFromBrowser();
      window.addEventListener('online', syncConnectionFromBrowser);
      window.addEventListener('offline', syncConnectionFromBrowser);
    }
    browserSyncSubscriberCount += 1;
  }

  return () => {
    unsubscribeStore();
    unsubscribeOnlineManager();
    if (typeof window !== 'undefined') {
      browserSyncSubscriberCount -= 1;
      if (browserSyncSubscriberCount === 0) {
        window.removeEventListener('online', syncConnectionFromBrowser);
        window.removeEventListener('offline', syncConnectionFromBrowser);
      }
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
