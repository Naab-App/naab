import type { SessionResponse } from '@/api/auth/types';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import {
  fetchFreshConvexAuthSession,
  syncFreshConvexAuthSession,
  toLegacySessionResponse
} from '@/lib/convex/auth-session';
import type { QueryClient } from '@tanstack/react-query';

export async function fetchFreshConvexSession(): Promise<SessionResponse> {
  const session = await fetchFreshConvexAuthSession();

  if (!session.isAuthenticated || !session.user || !convexClient) {
    return toLegacySessionResponse(session);
  }

  try {
    const activeClinic = await convexClient.query(
      convexApi.clinics.getActive,
      {}
    );
    const activeOrganizationId = activeClinic
      ? String(activeClinic.id)
      : null;

    return toLegacySessionResponse(session, activeOrganizationId);
  } catch {
    return toLegacySessionResponse(session);
  }
}

export async function syncFreshAuthSession(
  queryClient: QueryClient
): Promise<void> {
  await syncFreshConvexAuthSession(queryClient);
}
