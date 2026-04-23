import { useConvexAuth } from 'convex/react';

/**
 * When true, Convex queries that require a signed-in user should use args
 * `"skip"` instead of running unauthenticated.
 */
export function useConvexAuthedQuerySkip(): boolean {
  const { isLoading, isAuthenticated } = useConvexAuth();

  return isLoading || !isAuthenticated;
}
