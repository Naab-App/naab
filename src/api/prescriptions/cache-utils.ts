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

export type PrescriptionOptimisticContext = OptimisticContext<
  PrescriptionResponse,
  PrescriptionListResponse
>;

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

export const onMutateCreatePrescription = cacheUtils.onMutateCreate;
export const onMutateUpdatePrescription = cacheUtils.onMutateUpdate;
export const onMutateDeletePrescription = cacheUtils.onMutateDelete;
export const onErrorPrescription = cacheUtils.onError;
export const onSettledPrescription = cacheUtils.onSettled;
