import {
  clearPersistedQueryCache,
  syncFreshConvexAuthSession
} from '@/lib/convex/auth-session';
import { clinicsClient } from '@/lib/convex/clinics-client-functions';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics';
import type { AnyRouter } from '@tanstack/react-router';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

interface SwitchClinicRuntimeDeps {
  router: AnyRouter;
  activeClinic?: NonNullable<ActiveClinicResponse>;
}

export async function executeConvexClinicSwitch(
  deps: SwitchClinicRuntimeDeps
): Promise<void> {
  const convexSession = await syncFreshConvexAuthSession();

  if (!convexSession.user) {
    throw new Error('Failed to activate clinic');
  }

  const activeClinic =
    deps.activeClinic ?? (await clinicsClient.getActiveClinicSelection());

  if (!activeClinic) {
    throw new Error('Failed to activate clinic');
  }

  await clearClinicQueryCacheAndInvalidateRoutes(deps.router);
}

export async function clearClinicQueryCacheAndInvalidateRoutes(
  router: AnyRouter
): Promise<void> {
  await clearPersistedQueryCache();
  await invalidateClinicSwitchRoutes(router);
}
