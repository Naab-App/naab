import type { SessionResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import {
  fetchFreshConvexAuthSession,
  syncFreshConvexAuthSession,
  toLegacySessionResponse
} from '@/lib/convex/auth-session';
import { convexClient } from '@/lib/convex/client';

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
    const activeOrganizationId = activeClinic ? String(activeClinic.id) : null;

    return toLegacySessionResponse(session, activeOrganizationId);
  } catch {
    return toLegacySessionResponse(session);
  }
}

export async function syncFreshAuthSession(cache?: unknown): Promise<void> {
  await syncFreshConvexAuthSession(cache);
}
