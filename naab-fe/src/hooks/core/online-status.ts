import { useEffect, useSyncExternalStore } from 'react';
import { onlineManager } from '@tanstack/react-query';
import {
  type ConnectionIssue,
  useConnectionStore
} from '@/stores/connection';
import { isBrowserOffline } from '@/utils/common/network-status';

export function isBlockingConnectionIssue(issue: ConnectionIssue): boolean {
  return issue !== null;
}

function syncBrowserConnectionStatus(): void {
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

function listenToBrowserConnectionStatus(listener: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);

  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

function subscribeToConnectionIssue(onStoreChange: () => void) {
  const onBrowserConnectionChange = () => {
    syncBrowserConnectionStatus();
    onStoreChange();
  };
  const unsubscribeStore = useConnectionStore.subscribe(onStoreChange);
  const unsubscribeOnlineManager = onlineManager.subscribe(onStoreChange);
  const unsubscribeBrowser = listenToBrowserConnectionStatus(
    onBrowserConnectionChange
  );

  return () => {
    unsubscribeStore();
    unsubscribeOnlineManager();
    unsubscribeBrowser();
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
    syncBrowserConnectionStatus();
  }, []);
}
