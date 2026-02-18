import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { dashboardKeys } from '../dashboard/keys';
import { invoicesKeys } from '../invoices/keys';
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

export type PatientOptimisticContext = OptimisticContext<
  PatientResponse,
  PatientListResponse,
  PatientSummaryListResponse
>;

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
    organizationId: '',
    linkCode: '',
    linkToken: '',
    firstName: newPatient.firstName,
    lastName: newPatient.lastName,
    email: newPatient.email ?? null,
    phone: newPatient.phone ?? null,
    dateOfBirth: newPatient.dateOfBirth ?? null,
    gender: newPatient.gender ?? null,
    address: newPatient.address ?? null,
    notes: newPatient.notes ?? null,
    allergies: [],
    hasDangerAllergy: false,
    totalPaid: 0,
    totalUnpaid: 0,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }),
  summary: {
    keys: { summaries: patientsKeys.summaries },
    createOptimisticSummary: (newPatient) => ({
      id: crypto.randomUUID(),
      firstName: newPatient.firstName,
      lastName: newPatient.lastName
    }),
    shouldUpdateSummary: (updates) =>
      updates.firstName !== undefined || updates.lastName !== undefined,
    updateSummaryItem: (item, updates) => ({
      ...item,
      ...(updates.firstName !== undefined && { firstName: updates.firstName }),
      ...(updates.lastName !== undefined && { lastName: updates.lastName })
    })
  },
  additionalInvalidations: (queryClient) => {
    queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
    queryClient.invalidateQueries({
      queryKey: [...dashboardKeys.all, 'visitor-stats']
    });
    queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
    queryClient.invalidateQueries({ queryKey: visitsKeys.byDateRange() });
    queryClient.invalidateQueries({ queryKey: visitsKeys.byDate() });
    queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
  }
});

export const onMutateCreatePatient = cacheUtils.onMutateCreate;
export const onMutateUpdatePatient = cacheUtils.onMutateUpdate;
export const onMutateDeletePatient = cacheUtils.onMutateDelete;
export const onErrorPatient = cacheUtils.onError;
export const onSettledPatient = cacheUtils.onSettled;
