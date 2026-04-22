import type { QueryClient } from '@tanstack/react-query';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { dashboardKeys } from '../dashboard/keys';
import { familiesKeys } from '../families/keys';
import type { FamilyListResponse, FamilyResponse } from '../families/types';
import { visitsKeys } from '../visits/keys';
import { patientsKeys } from './keys';
import type {
  CreatePatientRequest,
  PatientListResponse,
  PatientResponse,
  PatientSummaryListResponse,
  UpdatePatientRequest
} from './types';

type PatientListItem = PatientListResponse['data'][number];
type PatientSummaryItem = PatientSummaryListResponse['data'][number];
type FamilyListQuerySnapshot = [
  readonly unknown[],
  FamilyListResponse | undefined
];
type FamilyDetailQuerySnapshot = [
  readonly unknown[],
  FamilyResponse | undefined
];

export type PatientOptimisticContext = OptimisticContext<
  PatientResponse,
  PatientListResponse,
  PatientSummaryListResponse
> & {
  previousFamilyLists?: FamilyListQuerySnapshot[];
  previousFamilyDetails?: FamilyDetailQuerySnapshot[];
};

function saveFamilyListQueries(
  queryClient: QueryClient
): FamilyListQuerySnapshot[] {
  return queryClient.getQueriesData<FamilyListResponse>({
    queryKey: familiesKeys.lists()
  });
}

function saveFamilyDetailQueries(
  queryClient: QueryClient
): FamilyDetailQuerySnapshot[] {
  return queryClient.getQueriesData<FamilyResponse>({
    queryKey: familiesKeys.details()
  });
}

function restoreFamilyQueries<TData>(
  queryClient: QueryClient,
  snapshots: Array<[readonly unknown[], TData | undefined]> | undefined
): void {
  if (!snapshots?.length) {
    return;
  }

  for (const [queryKey, data] of snapshots) {
    if (data === undefined) {
      queryClient.removeQueries({ queryKey, exact: true });

      continue;
    }

    queryClient.setQueryData(queryKey, data);
  }
}

function updateFamilyPatientName(
  family: FamilyResponse,
  patientId: string,
  fullName: string
): FamilyResponse {
  let didChange = false;
  let nextFamily = family;

  if (
    family.headPatientId === patientId &&
    family.headPatientName !== fullName
  ) {
    nextFamily = {
      ...nextFamily,
      headPatientName: fullName
    };
    didChange = true;
  }

  if (family.members?.length) {
    const nextMembers = family.members.map((member) => {
      if (member.id !== patientId || member.fullName === fullName) {
        return member;
      }

      didChange = true;

      return {
        ...member,
        fullName
      };
    });

    if (didChange) {
      nextFamily = {
        ...nextFamily,
        members: nextMembers
      };
    }
  }

  return didChange ? nextFamily : family;
}

function updateRelatedFamilyQueries(
  queryClient: QueryClient,
  patientId: string,
  fullName: string
): void {
  queryClient.setQueriesData<FamilyListResponse>(
    { queryKey: familiesKeys.lists() },
    (old) => {
      if (!old) return old;

      let didChange = false;
      const nextData = old.data.map((family) => {
        const nextFamily = updateFamilyPatientName(family, patientId, fullName);
        if (nextFamily !== family) {
          didChange = true;
        }

        return nextFamily;
      });

      return didChange
        ? {
            ...old,
            data: nextData
          }
        : old;
    }
  );

  queryClient.setQueriesData<FamilyResponse>(
    { queryKey: familiesKeys.details() },
    (old) => {
      if (!old) return old;

      return updateFamilyPatientName(old, patientId, fullName);
    }
  );
}

const cacheUtils = createCacheUtils<
  PatientResponse,
  PatientListResponse,
  CreatePatientRequest,
  UpdatePatientRequest,
  PatientListItem,
  PatientSummaryItem,
  PatientSummaryListResponse
>({
  keys: {
    all: patientsKeys.all,
    lists: patientsKeys.lists,
    detail: patientsKeys.detail
  },
  createOptimisticItem: (newPatient) => ({
    id: crypto.randomUUID(),
    customId: null,
    age: null,
    organizationId: '',
    linkCode: '',
    linkToken: '',
    fullName: newPatient.fullName,
    email: newPatient.email ?? null,
    phone: newPatient.phone ?? null,
    dateOfBirth: newPatient.dateOfBirth ?? null,
    gender: newPatient.gender ?? null,
    address: newPatient.address ?? null,
    city: null,
    state: null,
    postalCode: null,
    country: null,
    photoUrl: newPatient.photoUrl ?? null,
    notes: newPatient.notes ?? null,
    familyId: newPatient.familyId ?? null,
    family: null,
    primaryDentistId: newPatient.primaryDentistId ?? null,
    userId: null,
    allergies: [],
    hasDangerAllergy: false,
    balance: 0,
    totalInvoiced: 0,
    totalPaid: 0,
    totalUnpaid: 0,
    availableBalance: 0,
    visitCount: 0,
    lastVisitAt: null,
    dentitionType: newPatient.dentitionType ?? 'adult',
    isActive: true,
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }),
  summary: {
    keys: {
      summaries: patientsKeys.summaries,
      infiniteSummaries: patientsKeys.infiniteSummaries
    },
    createOptimisticSummary: (newPatient, tempId) => ({
      id: tempId ?? crypto.randomUUID(),
      customId: newPatient.customId ?? null,
      fullName: newPatient.fullName,
      photoUrl: newPatient.photoUrl ?? null
    }),
    createSummaryFromResponse: (data) => ({
      id: data.id,
      customId: data.customId,
      fullName: data.fullName,
      photoUrl: data.photoUrl
    }),
    shouldUpdateSummary: (updates) => updates.fullName !== undefined,
    updateSummaryItem: (item, updates) => ({
      ...item,
      ...(updates.fullName !== undefined && { fullName: updates.fullName })
    })
  },
  additionalInvalidations: (queryClient) => {
    queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'visitor-stats']
    });
    queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
  },
  skipCacheInvalidation: true
});

export const onMutateCreatePatient = cacheUtils.onMutateCreate;
export const onMutateDeletePatient = cacheUtils.onMutateDelete;
export const onSettledPatient = cacheUtils.onSettled;
export const setPatientCreatedFromResponse = cacheUtils.setCreatedFromResponse!;
export const setPatientFromResponse = cacheUtils.setUpdatedFromResponse;

export async function onMutateUpdatePatient(
  queryClient: QueryClient,
  patientId: string,
  updates: Partial<UpdatePatientRequest>
): Promise<PatientOptimisticContext> {
  const context = await cacheUtils.onMutateUpdate(
    queryClient,
    patientId,
    updates
  );

  if (typeof updates.fullName !== 'string') {
    return context;
  }

  const fullName = updates.fullName.trim();
  if (!fullName) {
    return context;
  }

  await queryClient.cancelQueries({
    queryKey: familiesKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: familiesKeys.details(),
    exact: false
  });

  const previousFamilyLists = saveFamilyListQueries(queryClient);
  const previousFamilyDetails = saveFamilyDetailQueries(queryClient);

  updateRelatedFamilyQueries(queryClient, patientId, fullName);

  return {
    ...context,
    previousFamilyLists,
    previousFamilyDetails
  };
}

export function onErrorPatient(
  queryClient: QueryClient,
  patientId: string | undefined,
  context: PatientOptimisticContext | undefined
): void {
  cacheUtils.onError(queryClient, patientId, context);
  restoreFamilyQueries(queryClient, context?.previousFamilyLists);
  restoreFamilyQueries(queryClient, context?.previousFamilyDetails);
}
