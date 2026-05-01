import type { AnyRouter } from '@tanstack/react-router';
import { isAppRouteMatch } from '@/utils/core/route-match';

function shouldInvalidateClinicSwitchRoute(match: {
  routeId: string;
}): boolean {
  return isAppRouteMatch(match.routeId);
}

export async function invalidateClinicSwitchRoutes(
  router: AnyRouter
): Promise<void> {
  router.clearCache({
    filter: shouldInvalidateClinicSwitchRoute
  });
  await router.invalidate({
    filter: shouldInvalidateClinicSwitchRoute,
    sync: true,
    forcePending: true
  });
}
