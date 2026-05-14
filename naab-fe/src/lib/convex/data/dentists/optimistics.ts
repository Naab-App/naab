import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptionalOptimisticCacheRollback,
  isConvexQueryKeyForFunctionName,
  setQueryDataWithOptionalOptimisticRollback,
  updateMatchingConvexQueryData
} from '@/lib/convex/cache-updates';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import type {
  DentistListResponse,
  DentistResponse,
  DentistSummaryListResponse,
  UpdateDentistRequest,
  UpdateDentistResponse
} from '@/lib/convex/data/dentists/types';
import type { StaffContextResponse } from '@/lib/convex/data/staff/types';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const DENTIST_LIST_QUERY_NAME = getFunctionName(convexApi.dentists.list);
const DENTIST_SUMMARY_QUERY_NAME = getFunctionName(convexApi.dentists.summary);
const STAFF_LIST_QUERY_NAME = getFunctionName(convexApi.clinicMembers.list);
const STAFF_CONTEXT_QUERY_NAME = getFunctionName(
  convexApi.clinicMembers.getContext
);

interface OptimisticDentistSnapshot {
  rollback: () => void;
}

interface DentistPatch {
  id: string;
  color?: string;
  commissionRate?: number;
}

function createRollback(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[]
): OptimisticDentistSnapshot {
  return {
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

function patchDentistRecord<T extends Record<string, unknown>>(
  dentist: T,
  body: UpdateDentistRequest
): T {
  const next: Record<string, unknown> = { ...dentist };

  if (body.licenseNumber !== undefined && 'licenseNumber' in next) {
    next.licenseNumber = body.licenseNumber;
  }
  if (body.specialization !== undefined && 'specialization' in next) {
    next.specialization = body.specialization;
  }
  if (body.phone !== undefined && 'phone' in next) {
    next.phone = body.phone;
  }
  if (body.bio !== undefined && 'bio' in next) {
    next.bio = body.bio;
  }
  if (body.commissionRate !== undefined && 'commissionRate' in next) {
    next.commissionRate = body.commissionRate;
  }
  if (body.color !== undefined && 'color' in next) {
    next.color = body.color;
  }
  if ('updatedAt' in next) {
    next.updatedAt = new Date().toISOString();
  }

  return next as T;
}

function patchDentistWithResponse<T extends Record<string, unknown>>(
  dentist: T,
  response: UpdateDentistResponse
): T {
  const next: Record<string, unknown> = { ...dentist };

  for (const key of [
    'licenseNumber',
    'specialization',
    'phone',
    'bio',
    'commissionRate',
    'color',
    'isArchived',
    'updatedAt'
  ]) {
    if (key in next) {
      next[key] = response[key as keyof UpdateDentistResponse];
    }
  }

  return next as T;
}

function getCachedDentist(
  queryClient: QueryClient,
  dentistId: string
): DentistResponse | null {
  const detail = queryClient.getQueryData<DentistResponse>(
    dentistQueries.detail(dentistId).queryKey
  );
  if (detail) {
    return detail;
  }

  const listQueries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, DENTIST_LIST_QUERY_NAME)
  });

  for (const query of listQueries) {
    const list = queryClient.getQueryData<DentistListResponse>(query.queryKey);
    const dentist = list?.data.find((item) => item.id === dentistId);
    if (dentist) {
      return dentist as DentistResponse;
    }
  }

  return null;
}

function syncDentistListsWithBody(
  queryClient: QueryClient,
  dentistId: string,
  body: UpdateDentistRequest,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<DentistListResponse>(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
    (previous) => {
      if (!previous?.data.some((item) => item.id === dentistId)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.map((item) =>
          item.id === dentistId ? patchDentistRecord(item, body) : item
        )
      };
    },
    rollbacks
  );

  updateMatchingConvexQueryData<DentistSummaryListResponse>(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
    (previous) => {
      if (!previous?.data.some((item) => item.id === dentistId)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.map((item) =>
          item.id === dentistId ? patchDentistRecord(item, body) : item
        )
      };
    },
    rollbacks
  );
}

function syncDentistListsWithResponse(
  queryClient: QueryClient,
  response: UpdateDentistResponse,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<DentistListResponse>(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
    (previous) => {
      if (!previous?.data.some((item) => item.id === response.id)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.map((item) =>
          item.id === response.id ? { ...item, ...response } : item
        )
      };
    },
    rollbacks
  );

  updateMatchingConvexQueryData<DentistSummaryListResponse>(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
    (previous) => {
      if (!previous?.data.some((item) => item.id === response.id)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.map((item) =>
          item.id === response.id
            ? patchDentistWithResponse(item, response)
            : item
        )
      };
    },
    rollbacks
  );
}

function syncStaffDentistFields(
  queryClient: QueryClient,
  dentist: DentistPatch,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<
    Array<{
      dentistId: string | null;
      color: string | null;
      commissionRate: number | null;
    }>
  >(
    queryClient,
    STAFF_LIST_QUERY_NAME,
    (previous) => {
      if (!previous?.some((row) => row.dentistId === dentist.id)) {
        return previous;
      }

      return previous.map((row) =>
        row.dentistId === dentist.id
          ? {
              ...row,
              color: dentist.color ?? row.color,
              commissionRate: dentist.commissionRate ?? row.commissionRate
            }
          : row
      );
    },
    rollbacks
  );

  updateMatchingConvexQueryData<StaffContextResponse>(
    queryClient,
    STAFF_CONTEXT_QUERY_NAME,
    (previous, args) => {
      if (!args || !previous || previous.dentistId !== dentist.id) {
        return previous;
      }

      return {
        ...previous,
        dentistColor: dentist.color ?? previous.dentistColor,
        commissionRate: dentist.commissionRate ?? previous.commissionRate
      };
    },
    rollbacks
  );
}

export function applyOptimisticDentistUpdate(
  queryClient: QueryClient,
  dentistId: string,
  body: UpdateDentistRequest
): OptimisticDentistSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  const cachedDentist = getCachedDentist(queryClient, dentistId);

  if (cachedDentist) {
    const optimisticDentist = patchDentistRecord(cachedDentist, body);
    setQueryDataWithOptionalOptimisticRollback<DentistResponse>(
      queryClient,
      dentistQueries.detail(dentistId).queryKey,
      () => optimisticDentist,
      rollbacks
    );
  }

  syncDentistListsWithBody(queryClient, dentistId, body, rollbacks);
  syncStaffDentistFields(
    queryClient,
    {
      id: dentistId,
      color: body.color,
      commissionRate: body.commissionRate
    },
    rollbacks
  );

  return createRollback(queryClient, rollbacks);
}

export function syncDentistUpdateToCache(
  queryClient: QueryClient,
  response: UpdateDentistResponse
) {
  queryClient.setQueryData(
    dentistQueries.detail(response.id).queryKey,
    response
  );
  syncDentistListsWithResponse(queryClient, response);
  syncStaffDentistFields(queryClient, {
    id: response.id,
    color: response.color,
    commissionRate: response.commissionRate
  });
}
