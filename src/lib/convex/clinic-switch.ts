import { api } from '@/lib/app-data';
import type { GetActiveClinicResponse } from '@/lib/domain-types/clinics';
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import {
  syncFreshConvexAuthSession,
  toLegacySessionResponse
} from '@/lib/convex/auth-session';
import { clearQueryCacheExceptAuth } from '@/utils/common/clear-query-cache-except-auth';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';
import type { QueryClient } from '@/lib/react-query-compat';
import type { AnyRouter } from '@tanstack/react-router';

interface SwitchClinicRuntimeDeps {
  queryClient: QueryClient;
  router: AnyRouter;
}

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

/**
 * After Convex has updated the user's `activeClinicId` (via `clinics.setActive`
 * or `clinics.create`), sync TanStack Query + the router.
 */
export async function executeConvexClinicSwitch(
  deps: SwitchClinicRuntimeDeps
): Promise<{
  activeOrganizationId: string;
  userId: string;
}> {
  const { queryClient, router } = deps;

  const convexSession = await syncFreshConvexAuthSession(queryClient);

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
  queryClient.setQueryData(api.auth.keys.getSession, legacy);

  await clearQueryCacheExceptAuth(queryClient);

  queryClient.setQueryData(
    api.clinics.keys.active,
    activeClinic as unknown as GetActiveClinicResponse
  );

  await invalidateClinicSwitchRoutes(router);

  return {
    activeOrganizationId,
    userId: convexSession.user.id
  };
}
