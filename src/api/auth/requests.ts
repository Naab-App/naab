import { authClient } from '@/lib/auth-client';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { fetchFreshConvexSession } from '@/lib/sync-auth-session';
import { useConnectionStore } from '@/stores/connection';

function setBackendDown() {
  const { issue, setIssue } = useConnectionStore.getState();
  if (issue !== 'offline') {
    setIssue('backend-down');
  }
}

export const functions = {
  getSession: async () => {
    try {
      return await fetchFreshConvexSession();
    } catch {
      setBackendDown();

      return { data: null, error: null };
    }
  },
  getFreshSession: async () => {
    try {
      return await fetchFreshConvexSession();
    } catch {
      setBackendDown();

      return { data: null, error: null };
    }
  },
  listAccounts: async () => {
    if (convexClient) {
      return await convexClient.query(
        convexApi.users.listCurrentUserAuthAccounts,
        {}
      );
    }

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
