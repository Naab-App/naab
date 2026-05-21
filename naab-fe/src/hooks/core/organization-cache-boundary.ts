import { useEffect, useRef } from 'react';
import { clearPersistedQueryCache } from '@/lib/convex/auth-session';
import { useSession } from '@/lib/convex/data/auth';
import { useRouter } from '@tanstack/react-router';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

export function useOrganizationCacheBoundary() {
  const router = useRouter();
  const { data } = useSession();
  const userId = data?.user.id;
  const orgId = data?.session.activeOrganizationId;
  const boundaryKey = userId && orgId ? `${userId}:${orgId}` : null;
  const prevKeyRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!boundaryKey) return;

    const prevKey = prevKeyRef.current;
    prevKeyRef.current = boundaryKey;
    if (
      prevKey === undefined ||
      prevKey === boundaryKey ||
      router.state.matches.some(
        (m) => m.routeId === '/_auth' || m.routeId.startsWith('/_auth/')
      )
    ) {
      return;
    }

    void clearPersistedQueryCache().finally(() => {
      void invalidateClinicSwitchRoutes(router);
    });
  }, [boundaryKey, router]);
}
