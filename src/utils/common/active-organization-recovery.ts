import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import { AppError } from '@/lib/errors';
import { getRouterInstance } from '@/lib/router';
import { invalidateClinicSwitchRoutes } from '@/utils/common/invalidate-clinic-switch-routes';

const INVALID_ACTIVE_ORGANIZATION_CODES = new Set([
  'NO_ACTIVE_ORGANIZATION',
  'ORGANIZATION_NOT_FOUND',
  'MEMBER_NOT_FOUND',
  'CLINIC_NOT_FOUND',
  'CLINIC_MEMBER_NOT_FOUND',
  'NOT_A_CLINIC_MEMBER'
]);

let invalidActiveOrganizationRecoveryPromise: Promise<void> | null = null;

export function isInvalidActiveOrganizationError(error: unknown): boolean {
  const appError = AppError.from(error);

  return INVALID_ACTIVE_ORGANIZATION_CODES.has(appError.getCode());
}

export async function recoverInvalidActiveOrganization(): Promise<void> {
  return (invalidActiveOrganizationRecoveryPromise ??= (async () => {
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
  }));
}
