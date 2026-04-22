import type { QueryClient } from '@/lib/react-query-compat';
import { dentistsKeys } from '../dentists/keys';
import type { DentistListResponse, DentistResponse } from '../dentists/types';
import { permissionsKeys } from '../permissions/keys';
import type { MyPermissionsResponse } from '../permissions/types';

export interface ViewerDentistContext {
  myDentistId: string | null;
  commissionRate: number;
}

interface DentistWithCommissionRate {
  id: string;
  commissionRate?: number | null;
}

/**
 * Dentist share of `amount`. `commissionRate` is a 0–1 fraction (Convex); if a
 * value &gt; 1 is passed, it is treated as a legacy percent (0–100).
 */
export function calculateCommissionShare(
  amount: number,
  commissionRate: number
): number {
  const rate =
    commissionRate > 1 ? commissionRate / 100 : commissionRate;
  return Math.round(amount * rate * 100) / 100;
}

export function resolveViewerDentistContext(
  queryClient: QueryClient,
  fallback?: Partial<ViewerDentistContext> | null
): ViewerDentistContext | null {
  if (fallback?.myDentistId) {
    return {
      myDentistId: fallback.myDentistId,
      commissionRate: fallback.commissionRate ?? 0
    };
  }

  const permissionQueries = queryClient.getQueriesData<MyPermissionsResponse>({
    queryKey: permissionsKeys.all
  });

  for (const [, data] of permissionQueries) {
    if (!data?.dentistId) {
      continue;
    }

    return {
      myDentistId: data.dentistId,
      commissionRate: data.commissionRate ?? 0
    };
  }

  return null;
}

function pickCommissionRate(
  item: DentistWithCommissionRate | undefined
): number | null {
  return typeof item?.commissionRate === 'number' ? item.commissionRate : null;
}

export function resolveDentistCommissionRate(
  queryClient: QueryClient,
  dentistId: string,
  fallbackRate?: number | null
): number | null {
  if (typeof fallbackRate === 'number') {
    return fallbackRate;
  }

  const detail = queryClient.getQueryData<DentistResponse>(
    dentistsKeys.detail(dentistId)
  );
  const detailRate = pickCommissionRate(detail as DentistWithCommissionRate);

  if (detailRate !== null) {
    return detailRate;
  }

  const dentistQueries = queryClient.getQueriesData<DentistListResponse>({
    queryKey: dentistsKeys.lists()
  });

  for (const [, data] of dentistQueries) {
    const dentist = data?.data.find((item) => item.id === dentistId);
    const rate = pickCommissionRate(dentist as DentistWithCommissionRate);

    if (rate !== null) {
      return rate;
    }
  }

  return null;
}
