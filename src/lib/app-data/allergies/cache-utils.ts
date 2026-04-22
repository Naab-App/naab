import type { QueryClient } from '@/lib/react-query-compat';
import { patientsKeys } from '../patients/keys';
import type { PatientListResponse, PatientResponse } from '../patients/types';
import { allergiesKeys } from './keys';
import type {
  AllergyListResponse,
  AllergyResponse,
  AssignPatientAllergiesRequest,
  CreateAllergyRequest,
  PatientAllergiesResponse,
  UpdateAllergyRequest
} from './types';

type PatientListQuerySnapshot = [
  readonly unknown[],
  PatientListResponse | undefined
];
type PatientDetailQuerySnapshot = [
  readonly unknown[],
  PatientResponse | undefined
];
type PatientAllergyQuerySnapshot = [
  readonly unknown[],
  PatientAllergiesResponse | undefined
];
type CachedPatientAllergy = NonNullable<PatientResponse['allergies']>[number];

export interface AllergyOptimisticContext {
  previousLists: Map<string, AllergyListResponse>;
  previousPatientAllergies?: PatientAllergyQuerySnapshot[];
  previousPatientLists?: PatientListQuerySnapshot[];
  previousPatientDetails?: PatientDetailQuerySnapshot[];
  tempId?: string;
}

export interface PatientAllergyOptimisticContext {
  previousPatientAllergies: PatientAllergiesResponse | undefined;
  previousPatientDetail: PatientResponse | undefined;
  previousPatientLists: PatientListQuerySnapshot[];
}

function getAllergyMapFromCache(queryClient: QueryClient) {
  const allergyMap = new Map<string, AllergyResponse>();
  const cachedAllergyLists = queryClient.getQueriesData<AllergyListResponse>({
    queryKey: allergiesKeys.lists()
  });

  cachedAllergyLists.forEach(([, list]) => {
    list?.data.forEach((allergy) => {
      allergyMap.set(allergy.id, allergy);
    });
  });

  return allergyMap;
}

function saveAllergyLists(
  queryClient: QueryClient
): Map<string, AllergyListResponse> {
  const listQueries = queryClient.getQueriesData<AllergyListResponse>({
    queryKey: allergiesKeys.lists()
  });

  return new Map(
    listQueries
      .filter(([, data]) => data !== undefined)
      .map(([queryKey, data]) => [
        JSON.stringify(queryKey),
        data as AllergyListResponse
      ])
  );
}

function restoreAllergyLists(
  queryClient: QueryClient,
  previousLists: Map<string, AllergyListResponse>
): void {
  for (const [serializedKey, data] of previousLists) {
    const queryKey = JSON.parse(serializedKey) as readonly unknown[];
    queryClient.setQueryData(queryKey, data);
  }
}

function savePatientAllergyQueries(
  queryClient: QueryClient
): PatientAllergyQuerySnapshot[] {
  return queryClient.getQueriesData<PatientAllergiesResponse>({
    queryKey: allergiesKeys.patientAllergies()
  });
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

function restoreQuerySnapshots<TData>(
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

function updatePatientAllergyQueries(
  queryClient: QueryClient,
  updater: (
    allergy: PatientAllergiesResponse['data'][number]
  ) => PatientAllergiesResponse['data'][number] | null
): void {
  queryClient.setQueriesData<PatientAllergiesResponse>(
    { queryKey: allergiesKeys.patientAllergies() },
    (old) => {
      if (!old) return old;

      let didChange = false;
      const nextData: PatientAllergiesResponse['data'] = [];

      for (const allergy of old.data) {
        const nextAllergy = updater(allergy);
        if (nextAllergy === null) {
          didChange = true;

          continue;
        }
        if (nextAllergy !== allergy) {
          didChange = true;
        }
        nextData.push(nextAllergy);
      }

      return didChange
        ? {
            ...old,
            data: nextData
          }
        : old;
    }
  );
}

function updatePatientRecordAllergies<T extends PatientResponse>(
  patient: T,
  updater: (allergy: CachedPatientAllergy) => CachedPatientAllergy | null
): T {
  if (!patient.allergies?.length) {
    return patient;
  }

  let didChange = false;
  const nextAllergies: CachedPatientAllergy[] = [];

  for (const allergy of patient.allergies) {
    const nextAllergy = updater(allergy);
    if (nextAllergy === null) {
      didChange = true;

      continue;
    }
    if (nextAllergy !== allergy) {
      didChange = true;
    }
    nextAllergies.push(nextAllergy);
  }

  if (!didChange) {
    return patient;
  }

  return {
    ...patient,
    allergies: nextAllergies,
    hasDangerAllergy: nextAllergies.some(
      (allergy) => allergy.dangerLevel === 'danger'
    )
  } as T;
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

export async function onMutateCreateAllergy(
  queryClient: QueryClient,
  newAllergy: CreateAllergyRequest
): Promise<AllergyOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: allergiesKeys.lists() });

  const previousLists = saveAllergyLists(queryClient);

  const optimisticAllergy: AllergyResponse = {
    id: crypto.randomUUID(),
    name: newAllergy.name,
    description: newAllergy.description ?? null,
    dangerLevel: newAllergy.dangerLevel,
    organizationId: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  queryClient.setQueriesData<AllergyListResponse>(
    { queryKey: allergiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return { ...old, data: [...old.data, optimisticAllergy] };
    }
  );

  return { previousLists, tempId: optimisticAllergy.id };
}

export function setCreatedAllergyIdFromResponse(
  queryClient: QueryClient,
  tempId: string,
  data: AllergyResponse
): void {
  queryClient.setQueriesData<AllergyListResponse>(
    { queryKey: allergiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((allergy) =>
          allergy.id === tempId ? data : allergy
        )
      };
    }
  );
}

export function setAllergyFromResponse(
  queryClient: QueryClient,
  allergyId: string,
  data: AllergyResponse
): void {
  queryClient.setQueriesData<AllergyListResponse>(
    { queryKey: allergiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((allergy) =>
          allergy.id === allergyId ? data : allergy
        )
      };
    }
  );
  updatePatientAllergyQueries(queryClient, (allergy) =>
    allergy.allergyId === allergyId
      ? {
          ...allergy,
          name: data.name,
          description: data.description,
          dangerLevel: data.dangerLevel
        }
      : allergy
  );
  updateAllPatientListQueries(queryClient, (patient) =>
    updatePatientRecordAllergies(patient, (allergy) =>
      allergy.allergyId === allergyId
        ? {
            ...allergy,
            name: data.name,
            dangerLevel: data.dangerLevel
          }
        : allergy
    )
  );
  updateAllPatientDetailQueries(queryClient, (patient) =>
    updatePatientRecordAllergies(patient, (allergy) =>
      allergy.allergyId === allergyId
        ? {
            ...allergy,
            name: data.name,
            dangerLevel: data.dangerLevel
          }
        : allergy
    )
  );
}

export async function onMutateUpdateAllergy(
  queryClient: QueryClient,
  allergyId: string,
  updates: UpdateAllergyRequest
): Promise<AllergyOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: allergiesKeys.lists() });
  await queryClient.cancelQueries({
    queryKey: allergiesKeys.patientAllergies(),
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

  const previousLists = saveAllergyLists(queryClient);
  const previousPatientAllergies = savePatientAllergyQueries(queryClient);
  const previousPatientLists = savePatientListQueries(queryClient);
  const previousPatientDetails = savePatientDetailQueries(queryClient);

  queryClient.setQueriesData<AllergyListResponse>(
    { queryKey: allergiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.map((allergy) =>
          allergy.id === allergyId
            ? { ...allergy, ...updates, updatedAt: new Date().toISOString() }
            : allergy
        )
      };
    }
  );

  updatePatientAllergyQueries(queryClient, (allergy) =>
    allergy.allergyId === allergyId
      ? {
          ...allergy,
          ...(updates.name !== undefined && { name: updates.name }),
          ...(updates.description !== undefined && {
            description: updates.description
          }),
          ...(updates.dangerLevel !== undefined && {
            dangerLevel: updates.dangerLevel
          })
        }
      : allergy
  );
  updateAllPatientListQueries(queryClient, (patient) =>
    updatePatientRecordAllergies(patient, (allergy) =>
      allergy.allergyId === allergyId
        ? {
            ...allergy,
            ...(updates.name !== undefined && { name: updates.name }),
            ...(updates.dangerLevel !== undefined && {
              dangerLevel: updates.dangerLevel
            })
          }
        : allergy
    )
  );
  updateAllPatientDetailQueries(queryClient, (patient) =>
    updatePatientRecordAllergies(patient, (allergy) =>
      allergy.allergyId === allergyId
        ? {
            ...allergy,
            ...(updates.name !== undefined && { name: updates.name }),
            ...(updates.dangerLevel !== undefined && {
              dangerLevel: updates.dangerLevel
            })
          }
        : allergy
    )
  );

  return {
    previousLists,
    previousPatientAllergies,
    previousPatientLists,
    previousPatientDetails
  };
}

export async function onMutateDeleteAllergy(
  queryClient: QueryClient,
  allergyId: string
): Promise<AllergyOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: allergiesKeys.lists() });
  await queryClient.cancelQueries({
    queryKey: allergiesKeys.patientAllergies(),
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

  const previousLists = saveAllergyLists(queryClient);
  const previousPatientAllergies = savePatientAllergyQueries(queryClient);
  const previousPatientLists = savePatientListQueries(queryClient);
  const previousPatientDetails = savePatientDetailQueries(queryClient);

  queryClient.setQueriesData<AllergyListResponse>(
    { queryKey: allergiesKeys.lists() },
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.filter((allergy) => allergy.id !== allergyId)
      };
    }
  );

  updatePatientAllergyQueries(queryClient, (allergy) =>
    allergy.allergyId === allergyId ? null : allergy
  );
  updateAllPatientListQueries(queryClient, (patient) =>
    updatePatientRecordAllergies(patient, (allergy) =>
      allergy.allergyId === allergyId ? null : allergy
    )
  );
  updateAllPatientDetailQueries(queryClient, (patient) =>
    updatePatientRecordAllergies(patient, (allergy) =>
      allergy.allergyId === allergyId ? null : allergy
    )
  );

  return {
    previousLists,
    previousPatientAllergies,
    previousPatientLists,
    previousPatientDetails
  };
}

export function onErrorAllergy(
  queryClient: QueryClient,
  context: AllergyOptimisticContext | undefined
): void {
  if (!context) return;
  restoreAllergyLists(queryClient, context.previousLists);
  restoreQuerySnapshots(queryClient, context.previousPatientAllergies);
  restoreQuerySnapshots(queryClient, context.previousPatientLists);
  restoreQuerySnapshots(queryClient, context.previousPatientDetails);
}

export function setAssignedPatientAllergiesFromResponse(
  queryClient: QueryClient,
  patientId: string,
  data: PatientAllergiesResponse
): void {
  const serverByAllergyId = new Map(
    data.data.map((item) => [item.allergyId, item])
  );

  queryClient.setQueryData<PatientAllergiesResponse>(
    allergiesKeys.patientAllergyList(patientId),
    (old) => {
      if (!old) {
        return data;
      }

      return {
        ...old,
        data: old.data.map((item) => {
          const serverItem = serverByAllergyId.get(item.allergyId);
          if (!serverItem) return item;

          return {
            ...item,
            id: serverItem.id
          };
        })
      };
    }
  );

  queryClient.setQueryData<PatientResponse>(
    patientsKeys.detail(patientId),
    (old) => {
      if (!old?.allergies) {
        return old;
      }

      return {
        ...old,
        allergies: old.allergies.map((item) => {
          const serverItem = serverByAllergyId.get(item.allergyId);
          if (!serverItem) return item;

          return {
            ...item,
            id: serverItem.id
          };
        })
      };
    }
  );

  queryClient.setQueriesData<PatientListResponse>(
    { queryKey: patientsKeys.lists() },
    (old) => {
      if (!old) {
        return old;
      }

      return {
        ...old,
        data: old.data.map((patient) =>
          patient.id === patientId
            ? {
                ...patient,
                allergies: patient.allergies?.map((item) => {
                  const serverItem = serverByAllergyId.get(item.allergyId);
                  if (!serverItem) return item;

                  return {
                    ...item,
                    id: serverItem.id
                  };
                })
              }
            : patient
        )
      };
    }
  );
}

export async function onMutateAssignPatientAllergies(
  queryClient: QueryClient,
  patientId: string,
  body: AssignPatientAllergiesRequest
): Promise<PatientAllergyOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: allergiesKeys.patientAllergyList(patientId)
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.detail(patientId)
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });

  const previousPatientAllergies =
    queryClient.getQueryData<PatientAllergiesResponse>(
      allergiesKeys.patientAllergyList(patientId)
    );
  const previousPatientDetail = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );
  const previousPatientLists = savePatientListQueries(queryClient);

  const allergyMap = getAllergyMapFromCache(queryClient);
  const previousDetailAllergies = previousPatientDetail?.allergies ?? [];

  const newPatientAllergies: PatientAllergiesResponse['data'] =
    body.allergyIds.map((allergyId) => {
      const existing = previousPatientAllergies?.data.find(
        (pa) => pa.allergyId === allergyId
      );
      if (existing) return existing;

      const detailAllergy = previousDetailAllergies.find(
        (pa) => pa.allergyId === allergyId
      );
      const allergy = allergyMap.get(allergyId);

      return {
        id: detailAllergy?.id ?? crypto.randomUUID(),
        allergyId,
        name: detailAllergy?.name ?? allergy?.name ?? '',
        description: detailAllergy?.description ?? allergy?.description ?? null,
        dangerLevel:
          detailAllergy?.dangerLevel ?? allergy?.dangerLevel ?? 'normal'
      };
    });

  queryClient.setQueryData<PatientAllergiesResponse>(
    allergiesKeys.patientAllergyList(patientId),
    { data: newPatientAllergies }
  );

  if (previousPatientDetail) {
    const hasDangerAllergy = newPatientAllergies.some(
      (a) => a.dangerLevel === 'danger'
    );

    queryClient.setQueryData<PatientResponse>(patientsKeys.detail(patientId), {
      ...previousPatientDetail,
      allergies: newPatientAllergies.map((a) => ({
        id: a.id,
        allergyId: a.allergyId,
        name: a.name,
        description: a.description,
        dangerLevel: a.dangerLevel
      })),
      hasDangerAllergy
    });
  }

  queryClient.setQueriesData<PatientListResponse>(
    { queryKey: patientsKeys.lists() },
    (old) => {
      if (!old) return old;

      const hasDangerAllergy = newPatientAllergies.some(
        (allergy) => allergy.dangerLevel === 'danger'
      );

      return {
        ...old,
        data: old.data.map((patient) =>
          patient.id === patientId
            ? {
                ...patient,
                allergies: newPatientAllergies.map((allergy) => ({
                  id: allergy.id,
                  allergyId: allergy.allergyId,
                  name: allergy.name,
                  description: allergy.description,
                  dangerLevel: allergy.dangerLevel
                })),
                hasDangerAllergy
              }
            : patient
        )
      };
    }
  );

  return {
    previousPatientAllergies,
    previousPatientDetail,
    previousPatientLists
  };
}

export async function onMutateRemovePatientAllergy(
  queryClient: QueryClient,
  patientId: string,
  allergyId: string
): Promise<PatientAllergyOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: allergiesKeys.patientAllergyList(patientId)
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.detail(patientId)
  });
  await queryClient.cancelQueries({
    queryKey: patientsKeys.lists(),
    exact: false
  });

  const previousPatientAllergies =
    queryClient.getQueryData<PatientAllergiesResponse>(
      allergiesKeys.patientAllergyList(patientId)
    );
  const previousPatientDetail = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );
  const previousPatientLists = savePatientListQueries(queryClient);

  queryClient.setQueryData<PatientAllergiesResponse>(
    allergiesKeys.patientAllergyList(patientId),
    (old) => {
      if (!old) return old;

      return {
        ...old,
        data: old.data.filter((a) => a.allergyId !== allergyId)
      };
    }
  );

  if (previousPatientDetail) {
    const remainingAllergies = (previousPatientAllergies?.data ?? []).filter(
      (a) => a.allergyId !== allergyId
    );
    const hasDangerAllergy = remainingAllergies.some(
      (a) => a.dangerLevel === 'danger'
    );

    queryClient.setQueryData<PatientResponse>(patientsKeys.detail(patientId), {
      ...previousPatientDetail,
      allergies: remainingAllergies.map((a) => ({
        id: a.id,
        allergyId: a.allergyId,
        name: a.name,
        description: a.description,
        dangerLevel: a.dangerLevel
      })),
      hasDangerAllergy
    });
  }

  queryClient.setQueriesData<PatientListResponse>(
    { queryKey: patientsKeys.lists() },
    (old) => {
      if (!old) return old;

      const remainingAllergies = (previousPatientAllergies?.data ?? []).filter(
        (allergy) => allergy.allergyId !== allergyId
      );
      const hasDangerAllergy = remainingAllergies.some(
        (allergy) => allergy.dangerLevel === 'danger'
      );

      return {
        ...old,
        data: old.data.map((patient) =>
          patient.id === patientId
            ? {
                ...patient,
                allergies: remainingAllergies.map((allergy) => ({
                  id: allergy.id,
                  allergyId: allergy.allergyId,
                  name: allergy.name,
                  description: allergy.description,
                  dangerLevel: allergy.dangerLevel
                })),
                hasDangerAllergy
              }
            : patient
        )
      };
    }
  );

  return {
    previousPatientAllergies,
    previousPatientDetail,
    previousPatientLists
  };
}

export function onErrorPatientAllergy(
  queryClient: QueryClient,
  patientId: string,
  context: PatientAllergyOptimisticContext | undefined
): void {
  if (!context) return;

  if (context.previousPatientAllergies) {
    queryClient.setQueryData(
      allergiesKeys.patientAllergyList(patientId),
      context.previousPatientAllergies
    );
  }
  if (context.previousPatientDetail) {
    queryClient.setQueryData(
      patientsKeys.detail(patientId),
      context.previousPatientDetail
    );
  }
  restoreQuerySnapshots(queryClient, context.previousPatientLists);
}

export function onSettledPatientAllergy(
  _queryClient: QueryClient,
  _patientId?: string
): void {
  // No invalidation: optimistic updates and success reconciliation keep cache in sync.
}
