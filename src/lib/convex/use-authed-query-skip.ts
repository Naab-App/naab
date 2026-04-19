import { useConvexAuth } from 'convex/react';
import { useAuthStore } from '@/stores/auth';

/**
 * Use with `useQuery(api.foo, skip ? 'skip' : args)` for Convex `authedQuery` /
 * `authedMutation` targets. Otherwise, when the session is cleared (logout or
 * expiry), subscriptions refetch and the server throws UNAUTHENTICATED while
 * the UI is still mounted.
 */
export function useConvexAuthedQuerySkip(): boolean {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const isLoggingOut = useAuthStore((s) => s.isLoggingOut);

  if (isLoggingOut) {
    return true;
  }
  if (isLoading) {
    return true;
  }

  return !isAuthenticated;
}
