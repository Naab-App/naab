import {
  clearPersistedQueryCache,
  syncFreshConvexAuthSession
} from '@/lib/convex/auth-session';
import { clinicsClient } from '@/lib/convex/clinics-client-functions';
import type { ActiveClinicResponse } from '@/lib/convex/data/clinics';
import type { AnyRouter } from '@tanstack/react-router';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';
import { writePersistedActiveOrganizationId } from '@/utils/core/active-organization-storage';

interface SwitchClinicRuntimeDeps {
  router: AnyRouter;
  activeClinic?: NonNullable<ActiveClinicResponse>;
}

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

  const activeClinic =
    deps.activeClinic ?? (await clinicsClient.getActiveClinicSelection());

  if (!activeClinic) {
    throw new Error('Failed to activate clinic');
  }

  const activeOrganizationId = String(activeClinic.id);
  writePersistedActiveOrganizationId(
    activeOrganizationId,
    convexSession.user.id
  );

  await clearPersistedQueryCache();
  await invalidateClinicSwitchRoutes(deps.router);

  return {
    activeOrganizationId,
    userId: convexSession.user.id
  };
}
