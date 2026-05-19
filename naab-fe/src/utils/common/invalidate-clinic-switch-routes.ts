import type { AnyRouter } from '@tanstack/react-router';
import { invalidatePdfPreviewResources } from '@/utils/common/pdf-preview-resources';
import { isAppRouteMatch } from '@/utils/core/route-match';

function shouldInvalidateClinicSwitchRoute(match: {
  routeId: string;
}): boolean {
  return isAppRouteMatch(match.routeId);
}

export async function invalidateClinicSwitchRoutes(
  router: AnyRouter
): Promise<void> {
  invalidatePdfPreviewResources();
  router.clearCache({
    filter: shouldInvalidateClinicSwitchRoute
  });
  await router.invalidate({
    filter: shouldInvalidateClinicSwitchRoute,
    sync: true,
    forcePending: true
  });
}
