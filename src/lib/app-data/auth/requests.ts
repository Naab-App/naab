import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { fetchFreshConvexSession } from '@/lib/sync-auth-session';

export const functions = {
  getSession: async () => {
    try {
      return await fetchFreshConvexSession();
    } catch {
      return { data: null, error: null };
    }
  },
  getFreshSession: async () => {
    try {
      return await fetchFreshConvexSession();
    } catch {
      return { data: null, error: null };
    }
  },
  listAccounts: async () => {
    if (!convexClient) {
      throw new Error('Convex client is not configured');
    }

    return await convexClient.query(
      convexApi.users.listCurrentUserAuthAccounts,
      {}
    );
  }
};

export const getSessionFn = functions.getSession;
export const listAccountsFn = functions.listAccounts;
