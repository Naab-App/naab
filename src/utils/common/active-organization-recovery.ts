import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { ApiError } from '@/lib/errors/api-error';
import { getRouterInstance } from '@/lib/router';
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
    try {
      if (convexClient) {
        await convexClient.mutation(convexApi.clinics.clearActive, {});
      }
    } catch {
      void 0;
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
