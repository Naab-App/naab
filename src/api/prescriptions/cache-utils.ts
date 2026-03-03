import type { QueryClient } from '@tanstack/react-query';
import { keys as authKeys } from '../auth/keys';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { keys } from './keys';
import type {
  CreatePrescriptionRequest,
  PrescriptionListResponse,
  PrescriptionResponse,
  UpdatePrescriptionRequest
} from './types';

type PrescriptionListItem = PrescriptionListResponse['data'][number];

interface SessionCacheData {
  data: {
    user: { id: string; name: string };
    session: unknown;
  } | null;
  error: unknown;
}

export type PrescriptionOptimisticContext = OptimisticContext<
  PrescriptionResponse,
  PrescriptionListResponse
>;

function getDentistNameFromCache(queryClient: QueryClient): string | null {
  const session = queryClient.getQueryData<SessionCacheData>(
    authKeys.session
  );

  return session?.data?.user?.name ?? null;
}

const cacheUtils = createCacheUtils<
  PrescriptionResponse,
  PrescriptionListResponse,
  CreatePrescriptionRequest,
  UpdatePrescriptionRequest,
  PrescriptionListItem
>({
  keys: {
    all: keys.all,
    lists: keys.lists,
    detail: keys.detail
  },
  createOptimisticItem: (newPrescription) => ({
    id: crypto.randomUUID(),
    patientId: newPrescription.patientId,
    dentistId: '',
    organizationId: '',
    clinicalDiagnosis: newPrescription.clinicalDiagnosis ?? null,
    status: 'active',
    notes: newPrescription.notes ?? null,
    dentistName: null,
    medications: newPrescription.medications.map((med, index) => ({
      id: crypto.randomUUID(),
      medicineId: '',
      drugName: med.drugName,
      dosage: med.dosage ?? null,
      route: med.route ?? null,
      frequency: med.frequency ?? null,
      duration: med.duration ?? null,
      specialInstructions: med.specialInstructions ?? null,
      sortOrder: med.sortOrder ?? index,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })),
    medicationCount: newPrescription.medications.length,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  })
});

export async function onMutateCreatePrescription(
  queryClient: QueryClient,
  variables: CreatePrescriptionRequest
): Promise<PrescriptionOptimisticContext> {
  const context = await cacheUtils.onMutateCreate(queryClient, variables);

  const dentistName = getDentistNameFromCache(queryClient);
  if (dentistName) {
    queryClient.setQueriesData<PrescriptionListResponse>(
      { queryKey: keys.lists() },
      (old) => {
        if (!old) return old;

        return {
          ...old,
          data: old.data.map((item) =>
            item.dentistName === null && item.patientId === variables.patientId
              ? { ...item, dentistName }
              : item
          )
        };
      }
    );
  }

  return context;
}

export function onSettledPrescription(
  queryClient: QueryClient,
  prescriptionId?: string
): void {
  if (prescriptionId) {
    queryClient.invalidateQueries({ queryKey: keys.detail(prescriptionId) });
  }
}

export const onMutateUpdatePrescription = cacheUtils.onMutateUpdate;
export const onMutateDeletePrescription = cacheUtils.onMutateDelete;
export const onErrorPrescription = cacheUtils.onError;
