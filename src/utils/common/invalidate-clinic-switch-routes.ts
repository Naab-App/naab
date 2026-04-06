import type { AnyRouter } from '@tanstack/react-router';

function shouldInvalidateClinicSwitchRoute(match: {
  routeId: string;
}): boolean {
  return match.routeId === '/_app' || match.routeId.startsWith('/_app/');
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
