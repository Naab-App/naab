import { api as convexApi } from '@/lib/convex/api';
import { queries as prescriptionQueries } from '@/lib/convex/data/prescriptions/queries';
import type {
  CreatePrescriptionRequest,
  CreatePrescriptionResponse,
  DeletePrescriptionResponse,
  GetPrescriptionsQueryParams,
  PrescriptionMedicationResponse,
  PrescriptionResponse,
  UpdatePrescriptionRequest,
  UpdatePrescriptionResponse
} from '@/lib/convex/data/prescriptions/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import {
  type OptimisticCacheRollback,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  createOptionalOptimisticCacheRollback,
  isConvexQueryKeyForFunctionName,
  normalizeOptionalText,
  setQueryDataWithOptionalOptimisticRollback,
  textIncludes,
  updateMatchingConvexQueryData
} from '@/lib/convex/optimistics';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const PRESCRIPTION_LIST_QUERY_NAME = getFunctionName(
  convexApi.prescriptions.listDetailedForPatient
);
const OPTIMISTIC_PRESCRIPTION_ID_PREFIX = 'optimistic-prescription:';
const OPTIMISTIC_PRESCRIPTION_MEDICATION_ID_PREFIX =
  'optimistic-prescription-medication:';

interface OptimisticPrescriptionSnapshot {
  optimisticPrescription: PrescriptionResponse | null;
  rollback: () => void;
}

interface OptimisticPrescriptionDeleteSnapshot {
  rollback: () => void;
}

type PrescriptionMedicationInput =
  | CreatePrescriptionRequest['medications'][number]
  | NonNullable<UpdatePrescriptionRequest['medications']>[number];

function createOptimisticPrescriptionId(): PrescriptionResponse['id'] {
  return createOptimisticId(
    OPTIMISTIC_PRESCRIPTION_ID_PREFIX
  ) as PrescriptionResponse['id'];
}

function createOptimisticMedicationId(
  prescriptionId: string
): PrescriptionMedicationResponse['id'] {
  return createOptimisticId(
    `${OPTIMISTIC_PRESCRIPTION_MEDICATION_ID_PREFIX}${prescriptionId}:`
  ) as PrescriptionMedicationResponse['id'];
}

function resolveMedicationDrugName(
  medication: PrescriptionMedicationInput
): string {
  return (
    normalizeOptionalText(medication.drugName) ??
    normalizeOptionalText('name' in medication ? medication.name : undefined) ??
    ''
  );
}

function buildOptimisticMedication(
  prescriptionId: string,
  medication: PrescriptionMedicationInput,
  index: number,
  nowIso: string
): PrescriptionMedicationResponse {
  return {
    id: createOptimisticMedicationId(prescriptionId),
    medicineId: '',
    drugName: resolveMedicationDrugName(medication),
    dosage: normalizeOptionalText(medication.dosage),
    route: normalizeOptionalText(medication.route),
    frequency: normalizeOptionalText(medication.frequency),
    duration: normalizeOptionalText(medication.duration),
    specialInstructions: normalizeOptionalText(medication.specialInstructions),
    sortOrder: medication.sortOrder ?? index,
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function buildOptimisticPrescription(
  body: CreatePrescriptionRequest
): PrescriptionResponse {
  const nowIso = new Date().toISOString();
  const prescriptionId = createOptimisticPrescriptionId();
  const medications = body.medications.map(
    (medication: PrescriptionMedicationInput, index: number) =>
      buildOptimisticMedication(prescriptionId, medication, index, nowIso)
  );

  return {
    id: prescriptionId,
    patientId: body.patientId as PrescriptionResponse['patientId'],
    dentistId: (body.dentistId ?? '') as PrescriptionResponse['dentistId'],
    organizationId: '' as PrescriptionResponse['organizationId'],
    clinicalDiagnosis: normalizeOptionalText(body.clinicalDiagnosis),
    status: 'active',
    notes: body.notes ?? null,
    dentistName: '',
    medications,
    medicationCount: medications.length,
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function matchesPrescriptionSearch(
  prescription: PrescriptionResponse,
  search: string | undefined
): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return (
    textIncludes(prescription.clinicalDiagnosis, needle) ||
    textIncludes(prescription.notes, needle) ||
    textIncludes(prescription.dentistName, needle) ||
    textIncludes(prescription.status, needle) ||
    prescription.medications.some(
      (medication: PrescriptionMedicationResponse) =>
        textIncludes(medication.drugName, needle) ||
        textIncludes(medication.dosage, needle) ||
        textIncludes(medication.route, needle) ||
        textIncludes(medication.frequency, needle) ||
        textIncludes(medication.duration, needle) ||
        textIncludes(medication.specialInstructions, needle)
    )
  );
}

function matchesPrescriptionListArgs(
  prescription: PrescriptionResponse,
  args: GetPrescriptionsQueryParams,
  isExistingListItem: boolean
): boolean {
  return (
    (!args.patientId || args.patientId === prescription.patientId) &&
    (!args.status || args.status === prescription.status) &&
    matchesPrescriptionSearch(prescription, args.search) &&
    (!args.filter || isExistingListItem)
  );
}

function sortPrescriptionListData(
  data: PrescriptionResponse[]
): PrescriptionResponse[] {
  return [...data].sort(
    (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)
  );
}

function upsertPrescriptionInList(
  previous: PrescriptionResponse[] | undefined,
  prescription: PrescriptionResponse,
  args: GetPrescriptionsQueryParams
): PrescriptionResponse[] | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.findIndex(
    (item) => item.id === prescription.id
  );
  const shouldInclude = matchesPrescriptionListArgs(
    prescription,
    args,
    existingIndex !== -1
  );

  if (!shouldInclude) {
    return existingIndex === -1
      ? previous
      : previous.filter((item) => item.id !== prescription.id);
  }

  const data =
    existingIndex === -1
      ? [prescription, ...previous]
      : previous.map((item) =>
          item.id === prescription.id ? prescription : item
        );

  return sortPrescriptionListData(data);
}

function removePrescriptionFromList(
  previous: PrescriptionResponse[] | undefined,
  prescriptionId: string
): PrescriptionResponse[] | undefined {
  if (!previous || !previous.some((item) => item.id === prescriptionId)) {
    return previous;
  }

  return previous.filter((item) => item.id !== prescriptionId);
}

function updatePrescriptionLists(
  queryClient: QueryClient,
  updater: (
    previous: PrescriptionResponse[] | undefined,
    args: GetPrescriptionsQueryParams
  ) => PrescriptionResponse[] | undefined,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryData<PrescriptionResponse[]>(
    queryClient,
    PRESCRIPTION_LIST_QUERY_NAME,
    (previous, args) =>
      args ? updater(previous, args as GetPrescriptionsQueryParams) : previous,
    rollbacks
  );
}

function getPrescriptionDetailQueryKey(prescriptionId: string) {
  return isLikelyConvexDocumentId(prescriptionId)
    ? prescriptionQueries.detail(prescriptionId).queryKey
    : null;
}

function getPrescriptionFromCache(
  queryClient: QueryClient,
  prescriptionId: string
): PrescriptionResponse | null {
  const detailQueryKey = getPrescriptionDetailQueryKey(prescriptionId);
  if (detailQueryKey) {
    const detail =
      queryClient.getQueryData<PrescriptionResponse>(detailQueryKey);
    if (detail) {
      return detail;
    }
  }

  for (const query of queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        PRESCRIPTION_LIST_QUERY_NAME
      )
  })) {
    const prescription = queryClient
      .getQueryData<PrescriptionResponse[]>(query.queryKey)
      ?.find((item) => item.id === prescriptionId);
    if (prescription) {
      return prescription;
    }
  }

  return null;
}

function syncPrescriptionToCache(
  queryClient: QueryClient,
  prescription: PrescriptionResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getPrescriptionDetailQueryKey(prescription.id);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      detailQueryKey,
      () => prescription,
      rollbacks
    );
  }

  updatePrescriptionLists(
    queryClient,
    (previous, args) => upsertPrescriptionInList(previous, prescription, args),
    rollbacks
  );
}

function replaceOptimisticPrescriptionInCache(
  queryClient: QueryClient,
  optimisticPrescriptionId: string,
  prescription: PrescriptionResponse
): void {
  updatePrescriptionLists(queryClient, (previous, args) =>
    upsertPrescriptionInList(
      removePrescriptionFromList(previous, optimisticPrescriptionId),
      prescription,
      args
    )
  );
  syncPrescriptionToCache(queryClient, prescription);
}

function removePrescriptionFromCache(
  queryClient: QueryClient,
  prescriptionId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getPrescriptionDetailQueryKey(prescriptionId);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<
      PrescriptionResponse | undefined
    >(queryClient, detailQueryKey, () => undefined, rollbacks);
  }

  updatePrescriptionLists(
    queryClient,
    (previous) => removePrescriptionFromList(previous, prescriptionId),
    rollbacks
  );
}

function applyPrescriptionUpdate(
  prescription: PrescriptionResponse,
  body: UpdatePrescriptionRequest
): PrescriptionResponse {
  const nowIso = new Date().toISOString();
  const medications =
    body.medications === undefined
      ? prescription.medications
      : body.medications.map(
          (medication: PrescriptionMedicationInput, index: number) =>
            buildOptimisticMedication(
              prescription.id,
              medication,
              index,
              nowIso
            )
        );

  return {
    ...prescription,
    clinicalDiagnosis:
      body.clinicalDiagnosis === undefined
        ? prescription.clinicalDiagnosis
        : normalizeOptionalText(body.clinicalDiagnosis),
    notes: body.notes === undefined ? prescription.notes : body.notes,
    medications,
    medicationCount: medications.length,
    updatedAt: nowIso
  };
}

function createNoopSnapshot(): OptimisticPrescriptionSnapshot {
  return { optimisticPrescription: null, rollback: () => undefined };
}

export function applyOptimisticPrescriptionCreate(
  queryClient: QueryClient,
  body: CreatePrescriptionRequest
): OptimisticPrescriptionSnapshot {
  const optimisticPrescription = buildOptimisticPrescription(body);
  const rollbacks: OptimisticCacheRollback[] = [];
  syncPrescriptionToCache(queryClient, optimisticPrescription, rollbacks);

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticPrescription
  });
}

export function replaceOptimisticPrescriptionCreate(
  queryClient: QueryClient,
  snapshot: OptimisticPrescriptionSnapshot,
  data: CreatePrescriptionResponse
): void {
  if (!snapshot.optimisticPrescription) {
    syncPrescriptionToCache(queryClient, data as PrescriptionResponse);

    return;
  }

  snapshot.rollback();
  replaceOptimisticPrescriptionInCache(
    queryClient,
    snapshot.optimisticPrescription.id,
    data as PrescriptionResponse
  );
}

export function applyOptimisticPrescriptionUpdate(
  queryClient: QueryClient,
  prescriptionId: string,
  body: UpdatePrescriptionRequest
): OptimisticPrescriptionSnapshot {
  const cachedPrescription = getPrescriptionFromCache(
    queryClient,
    prescriptionId
  );
  if (!cachedPrescription) {
    return createNoopSnapshot();
  }

  const optimisticPrescription = applyPrescriptionUpdate(
    cachedPrescription,
    body
  );
  const rollbacks: OptimisticCacheRollback[] = [];
  syncPrescriptionToCache(queryClient, optimisticPrescription, rollbacks);

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticPrescription
  });
}

export function keepOptimisticPrescriptionUpdate(
  queryClient: QueryClient,
  _snapshot: OptimisticPrescriptionSnapshot,
  data: UpdatePrescriptionResponse
): void {
  syncPrescriptionToCache(queryClient, data as PrescriptionResponse);
}

export function applyOptimisticPrescriptionDelete(
  queryClient: QueryClient,
  prescriptionId: string
): OptimisticPrescriptionDeleteSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  removePrescriptionFromCache(queryClient, prescriptionId, rollbacks);

  return {
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

export function keepOptimisticPrescriptionDelete(
  queryClient: QueryClient,
  data: DeletePrescriptionResponse
): void {
  removePrescriptionFromCache(queryClient, data.prescriptionId);
}
