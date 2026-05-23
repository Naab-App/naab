import { useEffect, useRef } from 'react';
import { clearPersistedQueryCache } from '@/lib/convex/auth-session';
import { useSession } from '@/lib/convex/data/auth';
import { useRouter } from '@tanstack/react-router';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

export function useOrganizationCacheBoundary() {
  const router = useRouter();
  const { data } = useSession();
  const boundaryKey =
    data?.user.id && data.session.activeOrganizationId
      ? `${data.user.id}:${data.session.activeOrganizationId}`
      : null;
  const prevKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!boundaryKey || prevKeyRef.current === boundaryKey) return;

    const hadPreviousBoundary = prevKeyRef.current !== null;
    prevKeyRef.current = boundaryKey;
    if (
      !hadPreviousBoundary ||
      router.state.matches.some(
        (match) =>
          match.routeId === '/_auth' || match.routeId.startsWith('/_auth/')
      )
    ) {
      return;
    }

    void clearPersistedQueryCache().finally(() => {
      void invalidateClinicSwitchRoutes(router);
    });
  }, [boundaryKey, router]);
}
