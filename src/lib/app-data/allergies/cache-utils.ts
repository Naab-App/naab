import type { QueryClient } from '@/lib/react-query-compat';
import { patientsKeys } from '../patients/keys';
import type { PatientListResponse, PatientResponse } from '../patients/types';
import { allergiesKeys } from './keys';
import type {
  AllergyListResponse,
  AllergyResponse,
  PatientAllergiesResponse
} from './types';

type CachedPatientAllergy = NonNullable<PatientResponse['allergies']>[number];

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

export function setAllergyCreatedFromResponse(
  queryClient: QueryClient,
  data: AllergyResponse
): void {
  queryClient.setQueriesData<AllergyListResponse>(
    { queryKey: allergiesKeys.lists() },
    (old) => {
      if (!old) {
        return old;
      }

      const idx = old.data.findIndex((a) => a.id === data.id);
      if (idx === -1) {
        return { ...old, data: [data, ...old.data] };
      }

      const next = [...old.data];
      next[idx] = data;

      return { ...old, data: next };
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

export function onSettledPatientAllergy(
  _queryClient: QueryClient,
  _patientId?: string
): void {}
