import { dashboardKeys } from '@/api/dashboard/keys';
import type { QueryClient } from '@tanstack/react-query';

import { patientsKeys } from './keys';
import type {
  CreatePatientRequest,
  PatientListResponse,
  PatientResponse,
  PatientSummaryListResponse,
  UpdatePatientRequest
} from './types';

export interface PatientOptimisticContext {
  previousPatient: PatientResponse | undefined;
  previousLists: Map<string, PatientListResponse>;
  previousSummaries: Map<string, PatientSummaryListResponse>;
}

/**
 * Saves all list queries matching the patients lists key to a Map for rollback.
 * Must be called BEFORE any mutations to capture the original state.
 */
function saveAllListQueries(
  queryClient: QueryClient
): Map<string, PatientListResponse> {
  const allListQueries = queryClient.getQueriesData<PatientListResponse>({
    queryKey: patientsKeys.lists()
  });

  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as PatientListResponse])
  );
}

/**
 * Saves all summary queries matching the patients summaries key to a Map for rollback.
 * Must be called BEFORE any mutations to capture the original state.
 */
function saveAllSummaryQueries(
  queryClient: QueryClient
): Map<string, PatientSummaryListResponse> {
  const allSummaryQueries =
    queryClient.getQueriesData<PatientSummaryListResponse>({
      queryKey: patientsKeys.summaries()
    });

  return new Map(
    allSummaryQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [
        JSON.stringify(key),
        data as PatientSummaryListResponse
      ])
  );
}

/**
 * Restores all list queries from a previously saved Map.
 * Used for rollback on error.
 */
function restoreAllListQueries(
  queryClient: QueryClient,
  previousLists: Map<string, PatientListResponse>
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
  previousSummaries: Map<string, PatientSummaryListResponse>
): void {
  for (const [keyStr, data] of previousSummaries) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

export async function onMutateCreatePatient(
  queryClient: QueryClient,
  newPatient: CreatePatientRequest
): Promise<PatientOptimisticContext> {
  // Cancel any in-flight queries to prevent race conditions
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.summaries(),
    exact: false
  });

  // Save ALL queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);
  const previousSummaries = saveAllSummaryQueries(queryClient);

  // Create optimistic patient
  const optimisticPatient: PatientListResponse['data'][number] = {
    id: crypto.randomUUID(),
    organizationId: '',
    firstName: newPatient.firstName,
    lastName: newPatient.lastName,
    email: newPatient.email ?? null,
    phone: newPatient.phone ?? null,
    dateOfBirth: newPatient.dateOfBirth ?? null,
    gender: newPatient.gender ?? null,
    address: newPatient.address ?? null,
    notes: newPatient.notes ?? null,
    totalPaid: 0,
    totalUnpaid: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Update all list caches optimistically using fuzzy matching
  const allListQueries = queryClient.getQueriesData<PatientListResponse>({
    queryKey: patientsKeys.lists()
  });

  for (const [queryKey, data] of allListQueries) {
    if (data) {
      queryClient.setQueryData<PatientListResponse>(queryKey, {
        ...data,
        data: [optimisticPatient, ...data.data],
        meta: {
          ...data.meta,
          total: data.meta.total + 1
        }
      });
    }
  }

  // Update summary caches optimistically
  const optimisticSummary: PatientSummaryListResponse['data'][number] = {
    id: optimisticPatient.id,
    firstName: newPatient.firstName,
    lastName: newPatient.lastName
  };

  const allSummaryQueries =
    queryClient.getQueriesData<PatientSummaryListResponse>({
      queryKey: patientsKeys.summaries()
    });

  for (const [queryKey, data] of allSummaryQueries) {
    if (data) {
      queryClient.setQueryData<PatientSummaryListResponse>(queryKey, {
        ...data,
        data: [optimisticSummary, ...data.data]
      });
    }
  }

  return { previousPatient: undefined, previousLists, previousSummaries };
}

export async function onMutateUpdatePatient(
  queryClient: QueryClient,
  patientId: string,
  updates: Partial<UpdatePatientRequest>
): Promise<PatientOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: patientsKeys.detail(patientId) });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.summaries(),
    exact: false
  });

  const previousPatient = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );

  // Save ALL queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);
  const previousSummaries = saveAllSummaryQueries(queryClient);

  // Update detail cache optimistically
  if (previousPatient) {
    queryClient.setQueryData<PatientResponse>(patientsKeys.detail(patientId), {
      ...previousPatient,
      ...updates,
      updatedAt: new Date().toISOString()
    } as PatientResponse);
  }

  // Update all list caches optimistically using explicit iteration
  const allListQueries = queryClient.getQueriesData<PatientListResponse>({
    queryKey: patientsKeys.lists()
  });

  for (const [queryKey, data] of allListQueries) {
    if (!data || !Array.isArray(data.data)) {
      continue;
    }

    queryClient.setQueryData<PatientListResponse>(queryKey, {
      ...data,
      data: data.data.map((patient) =>
        patient.id === patientId
          ? { ...patient, ...updates, updatedAt: new Date().toISOString() }
          : patient
      )
    });
  }

  // Update summary caches if name changed
  if (updates.firstName || updates.lastName) {
    const allSummaryQueries =
      queryClient.getQueriesData<PatientSummaryListResponse>({
        queryKey: patientsKeys.summaries()
      });

    for (const [queryKey, data] of allSummaryQueries) {
      if (!data || !Array.isArray(data.data)) {
        continue;
      }

      queryClient.setQueryData<PatientSummaryListResponse>(queryKey, {
        ...data,
        data: data.data.map((patient) =>
          patient.id === patientId
            ? {
                ...patient,
                ...(updates.firstName && { firstName: updates.firstName }),
                ...(updates.lastName && { lastName: updates.lastName })
              }
            : patient
        )
      });
    }
  }

  return { previousPatient, previousLists, previousSummaries };
}

export async function onMutateDeletePatient(
  queryClient: QueryClient,
  patientId: string
): Promise<PatientOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: patientsKeys.detail(patientId) });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.summaries(),
    exact: false
  });

  const previousPatient = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );

  // Save ALL queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);
  const previousSummaries = saveAllSummaryQueries(queryClient);

  // Remove from all list caches optimistically using explicit iteration
  const allListQueries = queryClient.getQueriesData<PatientListResponse>({
    queryKey: patientsKeys.lists()
  });

  for (const [queryKey, data] of allListQueries) {
    if (!data || !Array.isArray(data.data)) {
      continue;
    }

    queryClient.setQueryData<PatientListResponse>(queryKey, {
      ...data,
      data: data.data.filter((patient) => patient.id !== patientId),
      meta: {
        ...data.meta,
        total: Math.max(0, data.meta.total - 1)
      }
    });
  }

  // Remove from summary caches using explicit iteration
  const allSummaryQueries =
    queryClient.getQueriesData<PatientSummaryListResponse>({
      queryKey: patientsKeys.summaries()
    });

  for (const [queryKey, data] of allSummaryQueries) {
    if (!data || !Array.isArray(data.data)) {
      continue;
    }

    queryClient.setQueryData<PatientSummaryListResponse>(queryKey, {
      ...data,
      data: data.data.filter((patient) => patient.id !== patientId)
    });
  }

  // Remove detail cache
  queryClient.removeQueries({ queryKey: patientsKeys.detail(patientId) });

  return { previousPatient, previousLists, previousSummaries };
}

export function onErrorPatient(
  queryClient: QueryClient,
  patientId: string | undefined,
  context: PatientOptimisticContext | undefined
): void {
  if (context?.previousPatient && patientId) {
    queryClient.setQueryData(
      patientsKeys.detail(patientId),
      context.previousPatient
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

export function onSettledPatient(
  queryClient: QueryClient,
  patientId?: string
): void {
  queryClient.invalidateQueries({ queryKey: patientsKeys.all });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
  queryClient.invalidateQueries({
    queryKey: [...dashboardKeys.all, 'visitor-stats']
  });
  if (patientId) {
    queryClient.invalidateQueries({ queryKey: patientsKeys.detail(patientId) });
  }
}

export const optimisticUpdatePatient = onMutateUpdatePatient;
export const rollbackPatient = onErrorPatient;
