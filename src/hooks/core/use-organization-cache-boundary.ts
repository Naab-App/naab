import { useEffect, useRef } from 'react';
import { api } from '@/api';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { clearQueryCacheExceptAuth } from '@/utils/common/clear-query-cache-except-auth';

export function useOrganizationCacheBoundary() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const sessionQuery = api.auth.hooks.useGetSession();

  const sessionData = sessionQuery.data?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const activeOrganizationId = sessionData?.activeOrganizationId ?? null;

  const previousOrgIdRef = useRef<string | null>(activeOrganizationId);

  useEffect(() => {
    const previousOrgId = previousOrgIdRef.current;
    previousOrgIdRef.current = activeOrganizationId;

    if (previousOrgId === null || activeOrganizationId === null) return;
    if (previousOrgId === activeOrganizationId) return;

    void (async () => {
      await clearQueryCacheExceptAuth(queryClient);
      await queryClient.invalidateQueries({
        queryKey: api.permissions.keys.all
      });
      router.clearCache();
      await router.invalidate({ sync: true, forcePending: true });
    })();
  }, [activeOrganizationId, queryClient, router]);
}
