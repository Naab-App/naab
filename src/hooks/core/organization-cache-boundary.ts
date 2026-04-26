import { useEffect, useRef } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useSession } from '@/lib/convex/data/auth';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

export function useOrganizationCacheBoundary() {
  const router = useRouter();
  const session = useSession();
  const activeOrganizationId =
    session.data?.session.activeOrganizationId ?? null;
  const previousOrgIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const previousOrgId = previousOrgIdRef.current;
    previousOrgIdRef.current = activeOrganizationId;
    const isAuthRoute = router.state.matches.some(
      (match) =>
        match.routeId === '/_auth' || match.routeId.startsWith('/_auth/')
    );

    if (previousOrgId === undefined) return;
    if (previousOrgId === activeOrganizationId) return;
    if (isAuthRoute) return;

    void invalidateClinicSwitchRoutes(router);
  }, [activeOrganizationId, router]);
}
