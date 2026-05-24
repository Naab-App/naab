import type { AnyRouter } from '@tanstack/react-router';
import { invalidatePdfPreviewResources } from '@/utils/common/pdf-preview-resources';
import { isAppRouteMatch } from '@/utils/core/route-match';

export async function invalidateClinicSwitchRoutes(
  router: AnyRouter
): Promise<void> {
  invalidatePdfPreviewResources();
  const filter = (match: { routeId: string }) => isAppRouteMatch(match.routeId);
  router.clearCache({ filter });
  await router.invalidate({
    filter,
    sync: true,
    forcePending: true
  });
}
