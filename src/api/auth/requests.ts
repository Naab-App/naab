import { authClient } from '@/lib/auth-client';
import { isBrowserOffline, useConnectionStore } from '@/stores/connection';

function setBackendDown() {
  if (isBrowserOffline()) {
    return;
  }

  const { issue, setIssue } = useConnectionStore.getState();
  if (issue !== 'offline') {
    setIssue('backend-down');
  }
}

export const functions = {
  getSession: async () => {
    try {
      const session = await authClient.getSession();
      if (session.error?.status === 404) {
        setBackendDown();
      }

      return session;
    } catch {
      setBackendDown();

      return { data: null, error: null };
    }
  },
  getFreshSession: async () => {
    try {
      const session = await authClient.getSession({
        query: { disableCookieCache: true }
      });
      if (session.error?.status === 404) {
        setBackendDown();
      }

      return session;
    } catch {
      setBackendDown();

      return { data: null, error: null };
    }
  },
  listAccounts: async () => {
    const accounts = await authClient.listAccounts();
    if (accounts.error) {
      throw accounts.error;
    }
    if (!accounts.data) {
      throw new Error('No data returned from list accounts');
    }

    return accounts.data;
  }
};

export const getSessionFn = functions.getSession;
export const listAccountsFn = functions.listAccounts;
export { authClient };
