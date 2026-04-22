import { api } from '@/lib/app-data';
import type { SessionResponse } from '@/lib/domain-types/auth';
import { getGlobalQueryClient } from '@/lib/react-query-compat';

const queryClient = getGlobalQueryClient();
import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { ApiError } from '@/lib/errors/api-error';
import { getRouterInstance } from '@/lib/router';
import { clearQueryCacheExceptAuth } from '@/utils/common/clear-query-cache-except-auth';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

const INVALID_ACTIVE_ORGANIZATION_CODES = new Set([
  'NO_ACTIVE_ORGANIZATION',
  'ORGANIZATION_NOT_FOUND',
  'MEMBER_NOT_FOUND'
]);

const INVALID_ACTIVE_ORGANIZATION_ENDPOINTS = new Set([
  '/api/v1/roles/me/permissions',
  '/api/auth/organization/get-full-organization',
  '/api/auth/organization/get-active-member',
  '/api/auth/organization/get-active-member-role'
]);

let invalidActiveOrganizationRecoveryPromise: Promise<void> | null = null;

function setCachedActiveOrganizationId(organizationId: string | null): void {
  const cachedSession = queryClient.getQueryData(api.auth.keys.getSession) as
    | SessionResponse
    | undefined;

  if (!cachedSession?.data?.session) {
    return;
  }

  const sessionData = cachedSession.data.session as {
    activeOrganizationId?: string | null;
  };

  queryClient.setQueryData<SessionResponse>(api.auth.keys.getSession, {
    ...cachedSession,
    data: {
      ...cachedSession.data,
      session: {
        ...sessionData,
        activeOrganizationId: organizationId
      }
    }
  });
}

function getFreshSessionActiveOrganizationId(
  sessionResponse: SessionResponse | null
): string | null {
  const sessionData = sessionResponse?.data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;

  return sessionData?.activeOrganizationId ?? null;
}

export function isInvalidActiveOrganizationError(error: unknown): boolean {
  const apiError = ApiError.from(error);
  if (INVALID_ACTIVE_ORGANIZATION_CODES.has(apiError.getCode())) {
    return true;
  }

  const endpoint = apiError.getEndpoint();

  return (
    (apiError.isStatus(403) || apiError.isStatus(404)) &&
    !!endpoint &&
    INVALID_ACTIVE_ORGANIZATION_ENDPOINTS.has(endpoint)
  );
}

export async function recoverInvalidActiveOrganization(): Promise<void> {
  if (invalidActiveOrganizationRecoveryPromise) {
    return invalidActiveOrganizationRecoveryPromise;
  }

  invalidActiveOrganizationRecoveryPromise = (async () => {
    setCachedActiveOrganizationId(null);

    await clearQueryCacheExceptAuth(queryClient);
    await queryClient.cancelQueries({ queryKey: api.clinics.keys.all });

    queryClient.removeQueries({ queryKey: api.clinics.keys.all });
    queryClient.removeQueries({ queryKey: api.permissions.keys.all });

    try {
      if (convexClient) {
        await convexClient.mutation(convexApi.clinics.clearActive, {});
      }
    } catch {
      void 0;
    }

    const freshSession = await queryClient
      .fetchQuery({
        ...api.auth.queryOptions.session(),
        queryFn: api.auth.functions.getFreshSession,
        staleTime: 0,
        retry: false
      })
      .catch(() => null);

    if (getFreshSessionActiveOrganizationId(freshSession) !== null) {
      setCachedActiveOrganizationId(null);
    }

    const router = getRouterInstance();
    if (router) {
      await invalidateClinicSwitchRoutes(router);
    }
  })().finally(() => {
    invalidActiveOrganizationRecoveryPromise = null;
  });

  return invalidActiveOrganizationRecoveryPromise;
}
