import { useEffect, useRef } from 'react';
import { clearClinicQueryCacheAndInvalidateRoutes } from '@/lib/convex/clinic-switch';
import { useSession } from '@/lib/convex/data/auth';
import { useRouter, useRouterState } from '@tanstack/react-router';
import { isAuthRouteMatch } from '@/utils/core/route-match';

export function useOrganizationCacheBoundary() {
  const router = useRouter();
  const { data } = useSession();
  const isAuthRoute = useRouterState({
    select: (state) =>
      state.matches.some((match) => isAuthRouteMatch(match.routeId))
  });
  const userId = data?.user.id;
  const orgId = data?.session.activeOrganizationId;
  const boundaryKey = userId && orgId ? `${userId}:${orgId}` : null;
  const trackedBoundaryRef = useRef<{
    key: string | null;
    hasTracked: boolean;
  }>({ key: null, hasTracked: false });

  useEffect(() => {
    if (!boundaryKey) return;

    const tracked = trackedBoundaryRef.current;
    const didChange = tracked.hasTracked && tracked.key !== boundaryKey;
    trackedBoundaryRef.current = { key: boundaryKey, hasTracked: true };

    if (!didChange || isAuthRoute) return;

    void clearClinicQueryCacheAndInvalidateRoutes(router);
  }, [boundaryKey, isAuthRoute, router]);
}
