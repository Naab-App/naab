import type { QueryClient } from '@tanstack/react-query';
import { patientsKeys } from '../patients/keys';
import type { PatientResponse } from '../patients/types';
import { allergiesKeys } from './keys';
import type {
  AllergyListResponse,
  AllergyResponse,
  AssignPatientAllergiesRequest,
  CreateAllergyRequest,
  PatientAllergiesResponse,
  UpdateAllergyRequest
} from './types';

export interface AllergyOptimisticContext {
  previousLists: Map<string, AllergyListResponse>;
  tempId?: string;
}

export interface PatientAllergyOptimisticContext {
  previousPatientAllergies: PatientAllergiesResponse | undefined;
  previousPatientDetail: PatientResponse | undefined;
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
          allergy.id === tempId ? { ...allergy, id: data.id } : allergy
        )
      };
    }
  );
}

export async function onMutateUpdateAllergy(
  queryClient: QueryClient,
  allergyId: string,
  updates: UpdateAllergyRequest
): Promise<AllergyOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: allergiesKeys.lists() });

  const previousLists = saveAllergyLists(queryClient);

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

  return { previousLists };
}

export async function onMutateDeleteAllergy(
  queryClient: QueryClient,
  allergyId: string
): Promise<AllergyOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: allergiesKeys.lists() });

  const previousLists = saveAllergyLists(queryClient);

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

  return { previousLists };
}

export function onErrorAllergy(
  queryClient: QueryClient,
  context: AllergyOptimisticContext | undefined
): void {
  if (!context) return;
  restoreAllergyLists(queryClient, context.previousLists);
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

  const previousPatientAllergies =
    queryClient.getQueryData<PatientAllergiesResponse>(
      allergiesKeys.patientAllergyList(patientId)
    );
  const previousPatientDetail = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );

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
        dangerLevel: a.dangerLevel
      })),
      hasDangerAllergy
    });
  }

  return { previousPatientAllergies, previousPatientDetail };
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

  const previousPatientAllergies =
    queryClient.getQueryData<PatientAllergiesResponse>(
      allergiesKeys.patientAllergyList(patientId)
    );
  const previousPatientDetail = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );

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
        dangerLevel: a.dangerLevel
      })),
      hasDangerAllergy
    });
  }

  return { previousPatientAllergies, previousPatientDetail };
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
}

export function onSettledPatientAllergy(
  queryClient: QueryClient,
  patientId?: string
): void {
  queryClient.invalidateQueries({ queryKey: allergiesKeys.patientAllergies() });
  if (patientId) {
    queryClient.invalidateQueries({
      queryKey: patientsKeys.detail(patientId)
    });
  }
}
