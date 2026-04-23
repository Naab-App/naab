import { api as convexApi } from '@/lib/convex/api';
import {
  syncFreshConvexAuthSession,
  toLegacySessionResponse
} from '@/lib/convex/auth-session';
import { convexClient } from '@/lib/convex/client';
import type { AnyRouter } from '@tanstack/react-router';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

interface SwitchClinicRuntimeDeps {
  queryClient?: unknown;
  router: AnyRouter;
}

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

/**
 * After Convex updates the user's active clinic, sync the Convex auth snapshot
 * and invalidate TanStack Router so loaders/guards read the live Convex state.
 */
export async function executeConvexClinicSwitch(
  deps: SwitchClinicRuntimeDeps
): Promise<{
  activeOrganizationId: string;
  userId: string;
}> {
  const convexSession = await syncFreshConvexAuthSession();

  if (!convexSession.user) {
    throw new Error('Failed to activate clinic');
  }

  const activeClinic = await requireConvexClient().query(
    convexApi.clinics.getActive,
    {}
  );

  if (!activeClinic) {
    throw new Error('Failed to activate clinic');
  }

  const activeOrganizationId = String(activeClinic.id);
  const legacy = toLegacySessionResponse(convexSession);
  if (legacy.data) {
    legacy.data.session = {
      ...legacy.data.session,
      activeOrganizationId
    };
  }

  await invalidateClinicSwitchRoutes(deps.router);

  return {
    activeOrganizationId,
    userId: convexSession.user.id
  };
}
