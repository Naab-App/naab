import type { QueryClient } from '@tanstack/react-query';

import { dentistsKeys } from './keys';
import type {
  DentistListResponse,
  DentistResponse,
  DentistSummaryListResponse,
  CreateDentistRequest,
  UpdateDentistRequest
} from './types';

export interface DentistOptimisticContext {
  previousDentist: DentistResponse | undefined;
  previousLists: Map<string, DentistListResponse>;
  previousSummaries: Map<string, DentistSummaryListResponse>;
}

/**
 * Saves all list queries matching the dentists lists key to a Map for rollback.
 * Must be called BEFORE any mutations to capture the original state.
 */
function saveAllListQueries(
  queryClient: QueryClient
): Map<string, DentistListResponse> {
  const allListQueries = queryClient.getQueriesData<DentistListResponse>({
    queryKey: dentistsKeys.lists()
  });

  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as DentistListResponse])
  );
}

/**
 * Saves all summary queries matching the dentists summaries key to a Map for rollback.
 * Must be called BEFORE any mutations to capture the original state.
 */
function saveAllSummaryQueries(
  queryClient: QueryClient
): Map<string, DentistSummaryListResponse> {
  const allSummaryQueries = queryClient.getQueriesData<DentistSummaryListResponse>({
    queryKey: dentistsKeys.summaries()
  });

  return new Map(
    allSummaryQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as DentistSummaryListResponse])
  );
}

/**
 * Restores all list queries from a previously saved Map.
 * Used for rollback on error.
 */
function restoreAllListQueries(
  queryClient: QueryClient,
  previousLists: Map<string, DentistListResponse>
): void {
  for (const [keyStr, data] of previousLists) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

/**
 * Restores all summary queries from a previously saved Map.
 * Used for rollback on error.
 */
function restoreAllSummaryQueries(
  queryClient: QueryClient,
  previousSummaries: Map<string, DentistSummaryListResponse>
): void {
  for (const [keyStr, data] of previousSummaries) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

export async function onMutateCreateDentist(
  queryClient: QueryClient,
  newDentist: CreateDentistRequest
): Promise<DentistOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: dentistsKeys.lists() });
  await queryClient.cancelQueries({ queryKey: dentistsKeys.summaries() });

  // Save ALL queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);
  const previousSummaries = saveAllSummaryQueries(queryClient);

  // Create optimistic dentist matching API shape
  const optimisticDentist: DentistListResponse['data'][number] = {
    id: crypto.randomUUID(),
    userId: newDentist.userId,
    organizationId: '',
    licenseNumber: newDentist.licenseNumber ?? null,
    specialization: newDentist.specialization ?? null,
    phone: newDentist.phone ?? null,
    bio: newDentist.bio ?? null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Update all list caches optimistically
  queryClient.setQueriesData<DentistListResponse>(
    { queryKey: dentistsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: [optimisticDentist, ...old.data],
        meta: {
          ...old.meta,
          total: old.meta.total + 1
        }
      };
    }
  );

  // Update summary caches optimistically
  const optimisticSummary: DentistSummaryListResponse['data'][number] = {
    id: optimisticDentist.id,
    userId: newDentist.userId,
    specialization: newDentist.specialization ?? null,
    user: {
      id: newDentist.userId,
      name: '',
      image: null
    }
  };

  queryClient.setQueriesData<DentistSummaryListResponse>(
    { queryKey: dentistsKeys.summaries() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: [optimisticSummary, ...old.data]
      };
    }
  );

  return { previousDentist: undefined, previousLists, previousSummaries };
}

export async function onMutateUpdateDentist(
  queryClient: QueryClient,
  dentistId: string,
  updates: Partial<UpdateDentistRequest>
): Promise<DentistOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: dentistsKeys.detail(dentistId) });
  await queryClient.cancelQueries({ queryKey: dentistsKeys.lists() });
  await queryClient.cancelQueries({ queryKey: dentistsKeys.summaries() });

  const previousDentist = queryClient.getQueryData<DentistResponse>(
    dentistsKeys.detail(dentistId)
  );

  // Save ALL queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);
  const previousSummaries = saveAllSummaryQueries(queryClient);

  // Update detail cache optimistically
  if (previousDentist) {
    queryClient.setQueryData<DentistResponse>(dentistsKeys.detail(dentistId), {
      ...previousDentist,
      ...updates,
      updatedAt: new Date().toISOString()
    } as DentistResponse);
  }

  // Update all list caches optimistically
  queryClient.setQueriesData<DentistListResponse>(
    { queryKey: dentistsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((dentist) =>
          dentist.id === dentistId
            ? { ...dentist, ...updates, updatedAt: new Date().toISOString() }
            : dentist
        )
      };
    }
  );

  // Update summary caches if specialization changed
  if (updates.specialization) {
    queryClient.setQueriesData<DentistSummaryListResponse>(
      { queryKey: dentistsKeys.summaries() },
      (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map((dentist) =>
            dentist.id === dentistId
              ? {
                  ...dentist,
                  specialization: updates.specialization
                }
              : dentist
          )
        };
      }
    );
  }

  return { previousDentist, previousLists, previousSummaries };
}

export async function onMutateDeleteDentist(
  queryClient: QueryClient,
  dentistId: string
): Promise<DentistOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: dentistsKeys.detail(dentistId) });
  await queryClient.cancelQueries({ queryKey: dentistsKeys.lists() });
  await queryClient.cancelQueries({ queryKey: dentistsKeys.summaries() });
  await queryClient.cancelQueries({ queryKey: dentistsKeys.schedules() });

  const previousDentist = queryClient.getQueryData<DentistResponse>(
    dentistsKeys.detail(dentistId)
  );

  // Save ALL queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);
  const previousSummaries = saveAllSummaryQueries(queryClient);

  // Remove from all list caches optimistically
  queryClient.setQueriesData<DentistListResponse>(
    { queryKey: dentistsKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.filter((dentist) => dentist.id !== dentistId),
        meta: {
          ...old.meta,
          total: Math.max(0, old.meta.total - 1)
        }
      };
    }
  );

  // Remove from summary caches
  queryClient.setQueriesData<DentistSummaryListResponse>(
    { queryKey: dentistsKeys.summaries() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.filter((dentist) => dentist.id !== dentistId)
      };
    }
  );

  // Remove detail cache
  queryClient.removeQueries({ queryKey: dentistsKeys.detail(dentistId) });

  return { previousDentist, previousLists, previousSummaries };
}

export function onErrorDentist(
  queryClient: QueryClient,
  dentistId: string | undefined,
  context: DentistOptimisticContext | undefined
): void {
  if (context?.previousDentist && dentistId) {
    queryClient.setQueryData(
      dentistsKeys.detail(dentistId),
      context.previousDentist
    );
  }
  // Restore ALL list caches from the saved Map
  if (context?.previousLists) {
    restoreAllListQueries(queryClient, context.previousLists);
  }
  // Restore ALL summary caches from the saved Map
  if (context?.previousSummaries) {
    restoreAllSummaryQueries(queryClient, context.previousSummaries);
  }
}

export function onSettledDentist(
  queryClient: QueryClient,
  dentistId?: string
): void {
  queryClient.invalidateQueries({ queryKey: dentistsKeys.all });
  if (dentistId) {
    queryClient.invalidateQueries({ queryKey: dentistsKeys.detail(dentistId) });
  }
}
