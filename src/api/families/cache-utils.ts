import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import { patientsKeys } from '../patients/keys';
import type {
  PatientListResponse,
  PatientResponse,
  PatientSummaryListResponse
} from '../patients/types';
import { familiesKeys } from './keys';
import type {
  CreateFamilyRequest,
  FamilyListResponse,
  FamilyResponse,
  ManageFamilyMembersRequest,
  UpdateFamilyRequest
} from './types';

export interface FamilyOptimisticContext {
  previousLists: Map<string, FamilyListResponse>;
  previousDetail: FamilyResponse | undefined;
  tempId?: string;
}

function saveFamilyLists(
  queryClient: QueryClient
): Map<string, FamilyListResponse> {
  const listQueries = queryClient.getQueriesData<FamilyListResponse>({
    queryKey: familiesKeys.lists()
  });

  return new Map(
    listQueries
      .filter(([, data]) => data !== undefined)
      .map(([queryKey, data]) => [
        JSON.stringify(queryKey),
        data as FamilyListResponse
      ])
  );
}

function restoreFamilyLists(
  queryClient: QueryClient,
  previousLists: Map<string, FamilyListResponse>
): void {
  for (const [serializedKey, data] of previousLists) {
    const queryKey = JSON.parse(serializedKey) as readonly unknown[];
    queryClient.setQueryData(queryKey, data);
  }
}

function generateTempId(): string {
  return `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getPatientNamesMap(
  queryClient: QueryClient,
  patientIds: Set<string>
): Map<string, string> {
  const patientNames = new Map<string, string>();

  for (const patientId of patientIds) {
    const patientDetail = queryClient.getQueryData<PatientResponse>(
      patientsKeys.detail(patientId)
    );
    if (patientDetail?.fullName) {
      patientNames.set(patientId, patientDetail.fullName);
    }
  }

  const patientLists = queryClient.getQueriesData<PatientListResponse>({
    queryKey: patientsKeys.lists()
  });
  for (const [, listData] of patientLists) {
    if (!listData) continue;
    for (const patient of listData.data) {
      if (!patientIds.has(patient.id) || patientNames.has(patient.id)) continue;
      if (patient.fullName) {
        patientNames.set(patient.id, patient.fullName);
      }
    }
  }

  const patientSummaries =
    queryClient.getQueriesData<PatientSummaryListResponse>({
      queryKey: patientsKeys.summaries()
    });
  for (const [, summaryData] of patientSummaries) {
    if (!summaryData) continue;
    for (const patient of summaryData.data) {
      if (!patientIds.has(patient.id) || patientNames.has(patient.id)) continue;
      if (patient.fullName) {
        patientNames.set(patient.id, patient.fullName);
      }
    }
  }

  const infinitePatientSummaries = queryClient.getQueriesData<
    InfiniteData<PatientSummaryListResponse>
  >({
    queryKey: patientsKeys.infiniteSummaries()
  });
  for (const [, infiniteData] of infinitePatientSummaries) {
    if (!infiniteData) continue;
    for (const page of infiniteData.pages) {
      for (const patient of page.data) {
        if (!patientIds.has(patient.id) || patientNames.has(patient.id))
          continue;
        if (patient.fullName) {
          patientNames.set(patient.id, patient.fullName);
        }
      }
    }
  }

  return patientNames;
}

export async function onMutateCreateFamily(
  queryClient: QueryClient,
  newFamily: CreateFamilyRequest
): Promise<FamilyOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: familiesKeys.lists(),
    exact: false
  });

  const previousLists = saveFamilyLists(queryClient);

  const optimisticFamily: FamilyResponse = {
    id: generateTempId(),
    name: newFamily.name,
    headPatientId: newFamily.headPatientId ?? null,
    headPatientName: null,
    organizationId: '',
    memberCount: 0,
    members: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  queryClient.setQueriesData<FamilyListResponse>(
    { queryKey: familiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: [optimisticFamily, ...old.data],
        meta: { ...old.meta, total: old.meta.total + 1 }
      };
    }
  );

  return {
    previousLists,
    previousDetail: undefined,
    tempId: optimisticFamily.id
  };
}

export async function onMutateUpdateFamily(
  queryClient: QueryClient,
  familyId: string,
  updates: UpdateFamilyRequest
): Promise<FamilyOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: familiesKeys.detail(familyId) });
  await queryClient.cancelQueries({
    queryKey: familiesKeys.lists(),
    exact: false
  });

  const previousLists = saveFamilyLists(queryClient);
  const previousDetail = queryClient.getQueryData<FamilyResponse>(
    familiesKeys.detail(familyId)
  );

  if (previousDetail) {
    queryClient.setQueryData<FamilyResponse>(familiesKeys.detail(familyId), {
      ...previousDetail,
      ...updates,
      updatedAt: new Date().toISOString()
    });
  }

  queryClient.setQueriesData<FamilyListResponse>(
    { queryKey: familiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((family) =>
          family.id === familyId
            ? { ...family, ...updates, updatedAt: new Date().toISOString() }
            : family
        )
      };
    }
  );

  return { previousLists, previousDetail };
}

export async function onMutateDeleteFamily(
  queryClient: QueryClient,
  familyId: string
): Promise<FamilyOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: familiesKeys.detail(familyId) });
  await queryClient.cancelQueries({
    queryKey: familiesKeys.lists(),
    exact: false
  });

  const previousLists = saveFamilyLists(queryClient);
  const previousDetail = queryClient.getQueryData<FamilyResponse>(
    familiesKeys.detail(familyId)
  );

  queryClient.setQueriesData<FamilyListResponse>(
    { queryKey: familiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.filter((family) => family.id !== familyId),
        meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) }
      };
    }
  );

  queryClient.removeQueries({ queryKey: familiesKeys.detail(familyId) });

  return { previousLists, previousDetail };
}

export async function onMutateManageMembers(
  queryClient: QueryClient,
  familyId: string,
  body: ManageFamilyMembersRequest
): Promise<FamilyOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: familiesKeys.detail(familyId) });
  await queryClient.cancelQueries({
    queryKey: familiesKeys.lists(),
    exact: false
  });

  const previousLists = saveFamilyLists(queryClient);
  const previousDetail = queryClient.getQueryData<FamilyResponse>(
    familiesKeys.detail(familyId)
  );

  if (previousDetail) {
    const requestedMemberIds = new Set(body.memberPatientIds);
    const patientNamesMap = getPatientNamesMap(queryClient, requestedMemberIds);

    const updatedMembers = body.memberPatientIds.map((patientId) => {
      const existingMember = previousDetail.members?.find(
        (m) => m.id === patientId
      );

      return {
        id: patientId,
        fullName:
          existingMember?.fullName ??
          patientNamesMap.get(patientId) ??
          'Loading...',
        isHead: patientId === body.headPatientId
      };
    });

    queryClient.setQueryData<FamilyResponse>(familiesKeys.detail(familyId), {
      ...previousDetail,
      headPatientId: body.headPatientId ?? null,
      memberCount: body.memberPatientIds.length,
      members: updatedMembers,
      updatedAt: new Date().toISOString()
    });
  }

  queryClient.setQueriesData<FamilyListResponse>(
    { queryKey: familiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((family) =>
          family.id === familyId
            ? {
                ...family,
                memberCount: body.memberPatientIds.length,
                headPatientId: body.headPatientId ?? null,
                updatedAt: new Date().toISOString()
              }
            : family
        )
      };
    }
  );

  return { previousLists, previousDetail };
}

export function setFamilyFromResponse(
  queryClient: QueryClient,
  familyId: string,
  data: FamilyResponse
): void {
  queryClient.setQueryData<FamilyResponse>(familiesKeys.detail(familyId), data);
  queryClient.setQueriesData<FamilyListResponse>(
    { queryKey: familiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((family) =>
          family.id === familyId
            ? {
                ...family,
                ...data,
                memberCount: data.memberCount,
                headPatientId: data.headPatientId,
                headPatientName: data.headPatientName,
                updatedAt: data.updatedAt
              }
            : family
        )
      };
    }
  );
}

export function setFamilyCreatedFromResponse(
  queryClient: QueryClient,
  tempId: string,
  data: FamilyResponse
): void {
  queryClient.setQueryData<FamilyResponse>(familiesKeys.detail(data.id), data);
  queryClient.setQueriesData<FamilyListResponse>(
    { queryKey: familiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((family) => (family.id === tempId ? data : family))
      };
    }
  );
}

export function onErrorFamily(
  queryClient: QueryClient,
  familyId: string | undefined,
  context: FamilyOptimisticContext | undefined
): void {
  if (!context) return;

  restoreFamilyLists(queryClient, context.previousLists);

  if (familyId && context.previousDetail) {
    queryClient.setQueryData(
      familiesKeys.detail(familyId),
      context.previousDetail
    );
  }
}

export function onSettledFamily(
  queryClient: QueryClient,
  familyId?: string,
  error?: Error | null
): void {
  if (error) {
    queryClient.invalidateQueries({ queryKey: familiesKeys.all });
    if (familyId) {
      queryClient.invalidateQueries({
        queryKey: familiesKeys.detail(familyId)
      });
    }
  }
}
