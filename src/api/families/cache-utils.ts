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

type PatientListQuerySnapshot = [
  readonly unknown[],
  PatientListResponse | undefined
];
type PatientDetailQuerySnapshot = [
  readonly unknown[],
  PatientResponse | undefined
];

export interface FamilyOptimisticContext {
  previousLists: Map<string, FamilyListResponse>;
  previousDetail: FamilyResponse | undefined;
  previousPatientLists: PatientListQuerySnapshot[];
  previousPatientDetails: PatientDetailQuerySnapshot[];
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

function findFamilyInLists(
  previousLists: Map<string, FamilyListResponse>,
  familyId: string
): FamilyResponse | undefined {
  for (const familyList of previousLists.values()) {
    const family = familyList.data.find((item) => item.id === familyId);
    if (family) {
      return family;
    }
  }

  return undefined;
}

function generateTempId(): string {
  return `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function savePatientListQueries(
  queryClient: QueryClient
): PatientListQuerySnapshot[] {
  return queryClient.getQueriesData<PatientListResponse>({
    queryKey: patientsKeys.lists()
  });
}

function savePatientDetailQueries(
  queryClient: QueryClient
): PatientDetailQuerySnapshot[] {
  return queryClient.getQueriesData<PatientResponse>({
    queryKey: patientsKeys.details()
  });
}

function restorePatientQueries<TData>(
  queryClient: QueryClient,
  snapshots: Array<[readonly unknown[], TData | undefined]>
): void {
  for (const [queryKey, data] of snapshots) {
    if (data === undefined) {
      queryClient.removeQueries({ queryKey, exact: true });

      continue;
    }

    queryClient.setQueryData(queryKey, data);
  }
}

function updateAllPatientListQueries(
  queryClient: QueryClient,
  updater: (patient: PatientResponse) => PatientResponse
): void {
  queryClient.setQueriesData<PatientListResponse>(
    { queryKey: patientsKeys.lists() },
    (old) => {
      if (!old) return old;

      let didChange = false;
      const nextData = old.data.map((patient) => {
        const nextPatient = updater(patient);
        if (nextPatient !== patient) {
          didChange = true;
        }

        return nextPatient;
      });

      return didChange
        ? {
            ...old,
            data: nextData
          }
        : old;
    }
  );
}

function updateAllPatientDetailQueries(
  queryClient: QueryClient,
  updater: (patient: PatientResponse) => PatientResponse
): void {
  queryClient.setQueriesData<PatientResponse>(
    { queryKey: patientsKeys.details() },
    (old) => {
      if (!old) return old;

      return updater(old);
    }
  );
}

function setPatientFamily(
  patient: PatientResponse,
  familyId: string,
  familyName: string
): PatientResponse {
  if (patient.family?.id === familyId && patient.family.name === familyName) {
    return patient;
  }

  return {
    ...patient,
    family: {
      id: familyId,
      name: familyName
    }
  };
}

function clearPatientFamily(
  patient: PatientResponse,
  familyId: string
): PatientResponse {
  if (patient.family?.id !== familyId) {
    return patient;
  }

  return {
    ...patient,
    family: null
  };
}

function applyFamilyNameToPatient(
  patient: PatientResponse,
  familyId: string,
  familyName: string
): PatientResponse {
  if (patient.family?.id !== familyId || patient.family.name === familyName) {
    return patient;
  }

  return {
    ...patient,
    family: {
      ...patient.family,
      name: familyName
    }
  };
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
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.details(),
    exact: false
  });

  const previousLists = saveFamilyLists(queryClient);
  const previousPatientLists = savePatientListQueries(queryClient);
  const previousPatientDetails = savePatientDetailQueries(queryClient);
  const headPatientIds = new Set(
    newFamily.headPatientId ? [newFamily.headPatientId] : []
  );
  const patientNamesMap = getPatientNamesMap(queryClient, headPatientIds);
  const headPatientName =
    newFamily.headPatientId !== undefined && newFamily.headPatientId !== null
      ? (patientNamesMap.get(newFamily.headPatientId) ?? null)
      : null;
  const optimisticMembers =
    newFamily.headPatientId !== undefined && newFamily.headPatientId !== null
      ? [
          {
            id: newFamily.headPatientId,
            fullName: headPatientName ?? 'Loading...',
            isHead: true
          }
        ]
      : [];

  const optimisticFamily: FamilyResponse = {
    id: generateTempId(),
    name: newFamily.name,
    headPatientId: newFamily.headPatientId ?? null,
    headPatientName,
    organizationId: '',
    memberCount: optimisticMembers.length,
    members: optimisticMembers,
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

  if (newFamily.headPatientId) {
    updateAllPatientListQueries(queryClient, (patient) =>
      patient.id === newFamily.headPatientId
        ? setPatientFamily(patient, optimisticFamily.id, newFamily.name)
        : patient
    );
    updateAllPatientDetailQueries(queryClient, (patient) =>
      patient.id === newFamily.headPatientId
        ? setPatientFamily(patient, optimisticFamily.id, newFamily.name)
        : patient
    );
  }

  return {
    previousLists,
    previousDetail: undefined,
    previousPatientLists,
    previousPatientDetails,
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
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.details(),
    exact: false
  });

  const previousLists = saveFamilyLists(queryClient);
  const previousDetail = queryClient.getQueryData<FamilyResponse>(
    familiesKeys.detail(familyId)
  );
  const previousPatientLists = savePatientListQueries(queryClient);
  const previousPatientDetails = savePatientDetailQueries(queryClient);
  const fallbackFamily =
    previousDetail ?? findFamilyInLists(previousLists, familyId);
  const relatedPatientIds = new Set(
    fallbackFamily?.members?.map((member) => member.id) ?? []
  );
  if (fallbackFamily?.headPatientId) {
    relatedPatientIds.add(fallbackFamily.headPatientId);
  }
  if (updates.headPatientId) {
    relatedPatientIds.add(updates.headPatientId);
  }

  const patientNamesMap = getPatientNamesMap(queryClient, relatedPatientIds);
  const nextHeadPatientId =
    updates.headPatientId !== undefined
      ? (updates.headPatientId ?? null)
      : (fallbackFamily?.headPatientId ?? null);
  const nextHeadPatientName = nextHeadPatientId
    ? (patientNamesMap.get(nextHeadPatientId) ??
      fallbackFamily?.members?.find((member) => member.id === nextHeadPatientId)
        ?.fullName ??
      fallbackFamily?.headPatientName ??
      null)
    : null;

  if (previousDetail) {
    queryClient.setQueryData<FamilyResponse>(familiesKeys.detail(familyId), {
      ...previousDetail,
      ...updates,
      headPatientId: nextHeadPatientId,
      headPatientName: nextHeadPatientName,
      ...(previousDetail.members && {
        members: previousDetail.members.map((member) => ({
          ...member,
          isHead: nextHeadPatientId !== null && member.id === nextHeadPatientId
        }))
      }),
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
                ...updates,
                headPatientId: nextHeadPatientId,
                headPatientName: nextHeadPatientName,
                ...(family.members && {
                  members: family.members.map((member) => ({
                    ...member,
                    isHead:
                      nextHeadPatientId !== null &&
                      member.id === nextHeadPatientId
                  }))
                }),
                updatedAt: new Date().toISOString()
              }
            : family
        )
      };
    }
  );

  if (updates.name !== undefined) {
    updateAllPatientListQueries(queryClient, (patient) =>
      applyFamilyNameToPatient(patient, familyId, updates.name as string)
    );
    updateAllPatientDetailQueries(queryClient, (patient) =>
      applyFamilyNameToPatient(patient, familyId, updates.name as string)
    );
  }

  return {
    previousLists,
    previousDetail,
    previousPatientLists,
    previousPatientDetails
  };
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
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.details(),
    exact: false
  });

  const previousLists = saveFamilyLists(queryClient);
  const previousDetail = queryClient.getQueryData<FamilyResponse>(
    familiesKeys.detail(familyId)
  );
  const previousPatientLists = savePatientListQueries(queryClient);
  const previousPatientDetails = savePatientDetailQueries(queryClient);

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

  updateAllPatientListQueries(queryClient, (patient) =>
    clearPatientFamily(patient, familyId)
  );
  updateAllPatientDetailQueries(queryClient, (patient) =>
    clearPatientFamily(patient, familyId)
  );

  return {
    previousLists,
    previousDetail,
    previousPatientLists,
    previousPatientDetails
  };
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
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.details(),
    exact: false
  });

  const previousLists = saveFamilyLists(queryClient);
  const previousDetail = queryClient.getQueryData<FamilyResponse>(
    familiesKeys.detail(familyId)
  );
  const previousPatientLists = savePatientListQueries(queryClient);
  const previousPatientDetails = savePatientDetailQueries(queryClient);
  const fallbackFamily =
    previousDetail ?? findFamilyInLists(previousLists, familyId);
  const familyName = fallbackFamily?.name ?? '';

  const requestedMemberIds = new Set(body.memberPatientIds);
  const patientNamesMap = getPatientNamesMap(queryClient, requestedMemberIds);
  const updatedMembers = body.memberPatientIds.map((patientId) => {
    const existingMember = fallbackFamily?.members?.find(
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
  const nextHeadPatientName = body.headPatientId
    ? (patientNamesMap.get(body.headPatientId) ??
      updatedMembers.find((member) => member.id === body.headPatientId)
        ?.fullName ??
      fallbackFamily?.headPatientName ??
      null)
    : null;

  if (previousDetail) {
    queryClient.setQueryData<FamilyResponse>(familiesKeys.detail(familyId), {
      ...previousDetail,
      headPatientId: body.headPatientId ?? null,
      headPatientName: nextHeadPatientName,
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
                headPatientName: nextHeadPatientName,
                updatedAt: new Date().toISOString()
              }
            : family
        )
      };
    }
  );

  updateAllPatientListQueries(queryClient, (patient) => {
    if (requestedMemberIds.has(patient.id)) {
      return setPatientFamily(patient, familyId, familyName);
    }

    return clearPatientFamily(patient, familyId);
  });
  updateAllPatientDetailQueries(queryClient, (patient) => {
    if (requestedMemberIds.has(patient.id)) {
      return setPatientFamily(patient, familyId, familyName);
    }

    return clearPatientFamily(patient, familyId);
  });

  return {
    previousLists,
    previousDetail,
    previousPatientLists,
    previousPatientDetails
  };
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

  const memberIds = new Set(data.members?.map((member) => member.id) ?? []);
  if (data.headPatientId) {
    memberIds.add(data.headPatientId);
  }

  updateAllPatientListQueries(queryClient, (patient) => {
    if (memberIds.has(patient.id)) {
      return setPatientFamily(patient, data.id, data.name);
    }

    if (data.members && patient.family?.id === data.id) {
      return clearPatientFamily(patient, data.id);
    }

    return patient;
  });
  updateAllPatientDetailQueries(queryClient, (patient) => {
    if (memberIds.has(patient.id)) {
      return setPatientFamily(patient, data.id, data.name);
    }

    if (data.members && patient.family?.id === data.id) {
      return clearPatientFamily(patient, data.id);
    }

    return patient;
  });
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

  const memberIds = new Set(data.members?.map((member) => member.id) ?? []);
  if (data.headPatientId) {
    memberIds.add(data.headPatientId);
  }

  updateAllPatientListQueries(queryClient, (patient) => {
    if (patient.family?.id !== tempId && !memberIds.has(patient.id)) {
      return patient;
    }

    return setPatientFamily(patient, data.id, data.name);
  });
  updateAllPatientDetailQueries(queryClient, (patient) => {
    if (patient.family?.id !== tempId && !memberIds.has(patient.id)) {
      return patient;
    }

    return setPatientFamily(patient, data.id, data.name);
  });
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

  restorePatientQueries(queryClient, context.previousPatientLists);
  restorePatientQueries(queryClient, context.previousPatientDetails);
}

export function onSettledFamily(
  queryClient: QueryClient,
  familyId?: string,
  _error?: Error | null
): void {
  void queryClient.invalidateQueries({
    queryKey: familiesKeys.lists(),
    exact: false
  });

  if (familyId) {
    void queryClient.invalidateQueries({
      queryKey: familiesKeys.detail(familyId)
    });
  }

  void queryClient.invalidateQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });
  void queryClient.invalidateQueries({
    queryKey: patientsKeys.details(),
    exact: false
  });
}
