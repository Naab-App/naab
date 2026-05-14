import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  createOptionalOptimisticCacheRollback,
  isConvexQueryKeyForFunctionName,
  isOptimisticId,
  normalizeOptionalText,
  setQueryDataWithOptionalOptimisticRollback,
  updateMatchingConvexQueryData
} from '@/lib/convex/cache-updates';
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
import {
  type UnbrandConvexIds,
  isLikelyConvexDocumentId
} from '@/lib/convex/ids';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const PRESCRIPTION_LIST_QUERY_NAME = getFunctionName(
  convexApi.prescriptions.listDetailedForPatient
);
const OPTIMISTIC_PRESCRIPTION_ID_PREFIX = 'optimistic-prescription:';
const OPTIMISTIC_PRESCRIPTION_MEDICATION_ID_PREFIX =
  'optimistic-prescription-medication:';

type PrescriptionId = PrescriptionResponse['id'];
type PrescriptionMedicationInput =
  | CreatePrescriptionRequest['medications'][number]
  | NonNullable<UpdatePrescriptionRequest['medications']>[number];

export interface OptimisticPrescriptionSnapshot {
  optimisticPrescription: PrescriptionResponse | null;
  rollback: () => void;
}

export interface OptimisticPrescriptionDeleteSnapshot {
  rollback: () => void;
}

function createOptimisticPrescriptionId(): PrescriptionId {
  return createOptimisticId(
    OPTIMISTIC_PRESCRIPTION_ID_PREFIX
  ) as PrescriptionId;
}

function createOptimisticMedicationId(
  prescriptionId: string
): PrescriptionMedicationResponse['id'] {
  return createOptimisticId(
    `${OPTIMISTIC_PRESCRIPTION_MEDICATION_ID_PREFIX}${prescriptionId}:`
  ) as PrescriptionMedicationResponse['id'];
}

export function isOptimisticPrescriptionId(
  id: string | null | undefined
): boolean {
  return isOptimisticId(id, OPTIMISTIC_PRESCRIPTION_ID_PREFIX);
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
  const drugName = resolveMedicationDrugName(medication);

  return {
    id: createOptimisticMedicationId(prescriptionId),
    medicineId: '',
    drugName,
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
  const medications = body.medications.map((medication, index) =>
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

  const medicationValues = prescription.medications.flatMap((medication) => [
    medication.drugName,
    medication.dosage,
    medication.route,
    medication.frequency,
    medication.duration,
    medication.specialInstructions
  ]);
  const values = [
    prescription.clinicalDiagnosis,
    prescription.notes,
    prescription.dentistName,
    prescription.status,
    ...medicationValues
  ];

  return values.some((value) =>
    String(value ?? '')
      .toLowerCase()
      .includes(needle)
  );
}

function matchesPrescriptionListArgs(
  prescription: PrescriptionResponse,
  args: GetPrescriptionsQueryParams,
  isExistingListItem: boolean
): boolean {
  if (args.patientId && args.patientId !== prescription.patientId) {
    return false;
  }
  if (args.status && args.status !== prescription.status) {
    return false;
  }
  if (!matchesPrescriptionSearch(prescription, args.search)) {
    return false;
  }
  if (args.filter && !isExistingListItem) {
    return false;
  }

  return true;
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

function replacePrescriptionInList(
  previous: PrescriptionResponse[] | undefined,
  optimisticPrescriptionId: string,
  prescription: PrescriptionResponse,
  args: GetPrescriptionsQueryParams
): PrescriptionResponse[] | undefined {
  const withoutOptimisticPrescription = removePrescriptionFromList(
    previous,
    optimisticPrescriptionId
  );

  return upsertPrescriptionInList(
    withoutOptimisticPrescription,
    prescription,
    args
  );
}

function removePrescriptionLists(
  queryClient: QueryClient,
  prescriptionId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryData<PrescriptionResponse[]>(
    queryClient,
    PRESCRIPTION_LIST_QUERY_NAME,
    (previous) => removePrescriptionFromList(previous, prescriptionId),
    rollbacks
  );
}

function getPrescriptionDetailQueryKey(prescriptionId: string) {
  return isLikelyConvexDocumentId(prescriptionId)
    ? prescriptionQueries.detail(prescriptionId).queryKey
    : null;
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

  updateMatchingConvexQueryData<PrescriptionResponse[]>(
    queryClient,
    PRESCRIPTION_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? upsertPrescriptionInList(
            previous,
            prescription,
            args as UnbrandConvexIds<GetPrescriptionsQueryParams>
          )
        : previous,
    rollbacks
  );
}

function replaceOptimisticPrescriptionInCache(
  queryClient: QueryClient,
  optimisticPrescriptionId: string,
  prescription: PrescriptionResponse
): void {
  updateMatchingConvexQueryData<PrescriptionResponse[]>(
    queryClient,
    PRESCRIPTION_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? replacePrescriptionInList(
            previous,
            optimisticPrescriptionId,
            prescription,
            args as UnbrandConvexIds<GetPrescriptionsQueryParams>
          )
        : previous
  );

  syncPrescriptionToCache(queryClient, prescription);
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

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        PRESCRIPTION_LIST_QUERY_NAME
      )
  });

  for (const query of queries) {
    const list = queryClient.getQueryData<PrescriptionResponse[]>(
      query.queryKey
    );
    const prescription = list?.find((item) => item.id === prescriptionId);
    if (prescription) {
      return prescription;
    }
  }

  return null;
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

  removePrescriptionLists(queryClient, prescriptionId, rollbacks);
}

function applyPrescriptionUpdate(
  prescription: PrescriptionResponse,
  body: UpdatePrescriptionRequest
): PrescriptionResponse {
  const nowIso = new Date().toISOString();
  const medications =
    body.medications === undefined
      ? prescription.medications
      : body.medications.map((medication, index) =>
          buildOptimisticMedication(prescription.id, medication, index, nowIso)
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
  return {
    optimisticPrescription: null,
    rollback: () => undefined
  };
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
    return;
  }

  const prescription = {
    ...snapshot.optimisticPrescription,
    id: data.prescriptionId
  } as PrescriptionResponse;

  snapshot.rollback();
  replaceOptimisticPrescriptionInCache(
    queryClient,
    snapshot.optimisticPrescription.id,
    prescription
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
  _queryClient: QueryClient,
  _snapshot: OptimisticPrescriptionSnapshot,
  _data: UpdatePrescriptionResponse
): void {
  // The mutation returns only an id, so the optimistic read model stays in cache
  // until prescription queries are invalidated and reconciled from Convex.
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
