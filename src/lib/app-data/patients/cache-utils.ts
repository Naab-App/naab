import type { QueryClient } from '@/lib/react-query-compat';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { dashboardKeys } from '../dashboard/keys';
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
  return cacheUtils.onMutateUpdate(queryClient, patientId, updates);
}

export function onErrorPatient(
  queryClient: QueryClient,
  patientId: string | undefined,
  context: PatientOptimisticContext | undefined
): void {
  cacheUtils.onError(queryClient, patientId, context);
}
