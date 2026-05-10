import { syncFreshConvexAuthSession } from '@/lib/convex/auth-session';
import { clinicFunctions } from '@/lib/convex/client-functions';
import type { AnyRouter } from '@tanstack/react-router';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

interface SwitchClinicRuntimeDeps {
  router: AnyRouter;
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

  const activeClinic = await clinicFunctions.getActiveClinicSelection();

  if (!activeClinic) {
    throw new Error('Failed to activate clinic');
  }

  const activeOrganizationId = String(activeClinic.id);

  await invalidateClinicSwitchRoutes(deps.router);

  return {
    activeOrganizationId,
    userId: convexSession.user.id
  };
}
