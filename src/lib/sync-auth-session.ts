import type { SessionResponse } from '@/api/auth/types';
import {
  fetchFreshConvexAuthSession,
  syncFreshConvexAuthSession,
  toLegacySessionResponse
} from '@/lib/convex/auth-session';
import type { QueryClient } from '@tanstack/react-query';

export async function fetchFreshConvexSession(): Promise<SessionResponse> {
  return toLegacySessionResponse(await fetchFreshConvexAuthSession());
}

export async function syncFreshAuthSession(
  queryClient: QueryClient
): Promise<void> {
  await syncFreshConvexAuthSession(queryClient);
}
