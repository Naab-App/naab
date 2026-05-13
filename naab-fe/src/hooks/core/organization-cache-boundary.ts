import { useEffect, useRef } from 'react';
import { clearPersistedQueryCache } from '@/lib/convex/auth-session';
import { useSession } from '@/lib/convex/data/auth';
import { useRouter } from '@tanstack/react-router';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

export function useOrganizationCacheBoundary() {
  const router = useRouter();
  const session = useSession();
  const activeOrganizationId =
    session.data?.session.activeOrganizationId ?? null;
  const currentUserId = session.data?.user.id ?? null;
  const currentBoundaryKey =
    currentUserId && activeOrganizationId
      ? `${currentUserId}:${activeOrganizationId}`
      : null;
  const previousBoundaryKeyRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!currentBoundaryKey) {
      return;
    }

    const previousBoundaryKey = previousBoundaryKeyRef.current;
    previousBoundaryKeyRef.current = currentBoundaryKey;
    const isAuthRoute = router.state.matches.some(
      (match) =>
        match.routeId === '/_auth' || match.routeId.startsWith('/_auth/')
    );

    if (previousBoundaryKey === undefined) return;
    if (previousBoundaryKey === currentBoundaryKey) return;
    if (isAuthRoute) return;

    void clearPersistedQueryCache().finally(() => {
      void invalidateClinicSwitchRoutes(router);
    });
  }, [currentBoundaryKey, router]);
}
