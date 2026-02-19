import { authClient } from '@/lib/auth-client';
import { navigateTo } from '@/lib/router';
import { useAuthStore } from '@/stores/auth';

const QUERY_CACHE_STORAGE_KEY = 'dms-query-cache-v1';

let queryClientRef: {
  cancelQueries: () => Promise<void>;
  clear: () => void;
} | null = null;

let setLoggingOutGlobalRef: ((value: boolean) => void) | null = null;

export function registerQueryClient(client: {
  cancelQueries: () => Promise<void>;
  clear: () => void;
}): void {
  queryClientRef = client;
}

export function registerSetLoggingOutGlobal(
  fn: (value: boolean) => void
): void {
  setLoggingOutGlobalRef = fn;
}

function clearPersistedQueryCache(): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(QUERY_CACHE_STORAGE_KEY);
    }
  } catch {
    void 0;
  }
}

let isPerformingLogout = false;

export async function performFullLogout(): Promise<void> {
  if (isPerformingLogout) return;
  isPerformingLogout = true;

  try {
    if (setLoggingOutGlobalRef) {
      setLoggingOutGlobalRef(true);
    }

    useAuthStore.getState().setLoggingOut(true);

    if (queryClientRef) {
      await queryClientRef.cancelQueries();
      queryClientRef.clear();
    }

    clearPersistedQueryCache();

    navigateTo('/sign-in', { replace: true });

    authClient
      .signOut()
      .catch(() => undefined)
      .finally(() => {
        setLoggingOutGlobalRef?.(false);
        useAuthStore.getState().setLoggingOut(false);
      });
  } finally {
    setTimeout(() => {
      setLoggingOutGlobalRef?.(false);
      useAuthStore.getState().setLoggingOut(false);
      isPerformingLogout = false;
    }, 1000);
  }
}

export function resetLogoutState(): void {
  isPerformingLogout = false;
}
