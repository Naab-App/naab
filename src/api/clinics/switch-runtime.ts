import { api } from '@/api';
import type { QueryClient } from '@tanstack/react-query';
import type { AnyRouter } from '@tanstack/react-router';
import { clearQueryCacheExceptAuth } from '@/utils/common/clear-query-cache-except-auth';

interface SwitchClinicRuntimeDeps {
  queryClient: QueryClient;
  router: AnyRouter;
  skipRouterInvalidate?: boolean;
}

export async function executeClinicSwitch(
  deps: SwitchClinicRuntimeDeps
): Promise<{
  activeOrganizationId: string;
  userId: string;
}> {
  const { queryClient, router, skipRouterInvalidate } = deps;

  queryClient.removeQueries({ queryKey: api.auth.keys.getSession });
  queryClient.removeQueries({ queryKey: api.clinics.keys.active });

  const [session, activeClinic] = await Promise.all([
    queryClient.fetchQuery({
      queryKey: api.auth.keys.getSession,
      queryFn: api.auth.functions.getFreshSession,
      staleTime: 0
    }),
    queryClient.fetchQuery({
      queryKey: api.clinics.keys.active,
      queryFn: api.clinics.functions.getActiveClinic,
      staleTime: 0
    })
  ]);

  const sessionData = session?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  const activeOrganizationId = sessionData?.activeOrganizationId ?? null;
  const sessionUser = session?.data?.user ?? null;

  if (!activeOrganizationId || !activeClinic || !sessionUser) {
    throw new Error('Failed to activate clinic');
  }

  if (!skipRouterInvalidate) {
    await clearQueryCacheExceptAuth(queryClient);
  }

  await queryClient.invalidateQueries({
    queryKey: api.permissions.keys.all
  });

  await queryClient.prefetchQuery(
    api.permissions.queryOptions.my({
      organizationId: activeOrganizationId,
      userId: sessionUser.id,
      enabled: true
    })
  );

  if (!skipRouterInvalidate) {
    router.clearCache();
    await router.invalidate({ sync: true, forcePending: true });
  }

  return {
    activeOrganizationId,
    userId: sessionUser.id
  };
}
