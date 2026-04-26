import { syncFreshConvexAuthSession } from '@/lib/convex/data/auth/requests';
import { getActiveClinicSelectionFn } from '@/lib/convex/data/clinics/requests';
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

  const activeClinic = await getActiveClinicSelectionFn();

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
