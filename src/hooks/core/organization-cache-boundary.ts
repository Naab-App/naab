import { useEffect, useRef } from 'react';
import { api } from '@/lib/app-data';
import { useQueryClient } from '@/lib/react-query-compat';
import { useRouter } from '@tanstack/react-router';
import { clearQueryCacheExceptAuth } from '@/utils/common/clear-query-cache-except-auth';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

export function useOrganizationCacheBoundary() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const sessionQuery = api.auth.hooks.useGetSession();

  const sessionData = sessionQuery.data?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const activeOrganizationId = sessionData?.activeOrganizationId ?? null;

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
    if (isAuthRoute) {
      return;
    }

    void (async () => {
      await clearQueryCacheExceptAuth(queryClient);
      await queryClient.invalidateQueries({
        queryKey: api.permissions.keys.all
      });
      await invalidateClinicSwitchRoutes(router);
    })();
  }, [activeOrganizationId, queryClient, router]);
}
