import { api as convexApi } from '@/lib/convex/api';
import { isConvexQueryKeyForFunctionName } from '@/lib/convex/cache-updates';
import {
  isLikelyConvexDocumentId,
  type UnbrandConvexIds
} from '@/lib/convex/ids';
import { queries as prescriptionQueries } from '@/lib/convex/data/prescriptions/queries';
import type {
  CreatePrescriptionRequest,
  CreatePrescriptionResponse,
  GetPrescriptionsQueryParams,
  PrescriptionMedicationResponse,
  PrescriptionResponse,
  UpdatePrescriptionRequest,
  UpdatePrescriptionResponse
} from '@/lib/convex/data/prescriptions/types';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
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

interface PrescriptionCacheRollback {
  queryKey: QueryKey;
  previous: unknown;
  optimistic: unknown;
}

export interface OptimisticPrescriptionSnapshot {
  optimisticPrescription: PrescriptionResponse | null;
  rollback: () => void;
}

let optimisticPrescriptionSequence = 0;
let optimisticPrescriptionMedicationSequence = 0;

function createOptimisticPrescriptionId(): PrescriptionId {
  optimisticPrescriptionSequence += 1;

  return `${OPTIMISTIC_PRESCRIPTION_ID_PREFIX}${Date.now()}:${optimisticPrescriptionSequence}` as PrescriptionId;
}

function createOptimisticMedicationId(
  prescriptionId: string
): PrescriptionMedicationResponse['id'] {
  optimisticPrescriptionMedicationSequence += 1;

  return `${OPTIMISTIC_PRESCRIPTION_MEDICATION_ID_PREFIX}${prescriptionId}:${Date.now()}:${optimisticPrescriptionMedicationSequence}` as PrescriptionMedicationResponse['id'];
}

export function isOptimisticPrescriptionId(
  id: string | null | undefined
): boolean {
  return !!id && id.startsWith(OPTIMISTIC_PRESCRIPTION_ID_PREFIX);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getQueryKeyArgs(queryKey: QueryKey): Record<string, unknown> | null {
  const args = queryKey[2];

  return isRecord(args) ? args : null;
}

function createRollback(
  queryClient: QueryClient,
  rollbacks: PrescriptionCacheRollback[]
): () => void {
  return () => {
    for (const rollback of rollbacks.reverse()) {
      if (queryClient.getQueryData(rollback.queryKey) !== rollback.optimistic) {
        continue;
      }

      queryClient.setQueryData(rollback.queryKey, rollback.previous);
    }
  };
}

function setQueryDataWithRollback<TData>(
  queryClient: QueryClient,
  rollbacks: PrescriptionCacheRollback[],
  queryKey: QueryKey,
  updater: (previous: TData | undefined) => TData | undefined
): void {
  const previous = queryClient.getQueryData<TData>(queryKey);
  const optimistic = updater(previous);
  if (optimistic === previous) {
    return;
  }

  rollbacks.push({ queryKey, previous, optimistic });
  queryClient.setQueryData(queryKey, optimistic);
}

function normalizeOptionalText(
  value: string | null | undefined
): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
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

function getPrescriptionDetailQueryKey(prescriptionId: string) {
  return isLikelyConvexDocumentId(prescriptionId)
    ? prescriptionQueries.detail(prescriptionId).queryKey
    : null;
}

function syncPrescriptionToCache(
  queryClient: QueryClient,
  prescription: PrescriptionResponse,
  rollbacks?: PrescriptionCacheRollback[]
): void {
  const detailQueryKey = getPrescriptionDetailQueryKey(prescription.id);
  if (detailQueryKey) {
    if (rollbacks) {
      setQueryDataWithRollback(
        queryClient,
        rollbacks,
        detailQueryKey,
        () => prescription
      );
    } else {
      queryClient.setQueryData(detailQueryKey, prescription);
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
    const args = getQueryKeyArgs(query.queryKey);
    if (!args) {
      continue;
    }

    const updater = (previous: PrescriptionResponse[] | undefined) =>
      upsertPrescriptionInList(
        previous,
        prescription,
        args as UnbrandConvexIds<GetPrescriptionsQueryParams>
      );

    if (rollbacks) {
      setQueryDataWithRollback(queryClient, rollbacks, query.queryKey, updater);
    } else {
      queryClient.setQueryData(query.queryKey, updater);
    }
  }
}

function replaceOptimisticPrescriptionInCache(
  queryClient: QueryClient,
  optimisticPrescriptionId: string,
  prescription: PrescriptionResponse
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        PRESCRIPTION_LIST_QUERY_NAME
      )
  });

  for (const query of queries) {
    const args = getQueryKeyArgs(query.queryKey);
    if (!args) {
      continue;
    }

    queryClient.setQueryData<PrescriptionResponse[]>(
      query.queryKey,
      (previous) =>
        replacePrescriptionInList(
          previous,
          optimisticPrescriptionId,
          prescription,
          args as UnbrandConvexIds<GetPrescriptionsQueryParams>
        )
    );
  }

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
  const rollbacks: PrescriptionCacheRollback[] = [];

  syncPrescriptionToCache(queryClient, optimisticPrescription, rollbacks);

  return {
    optimisticPrescription,
    rollback:
      rollbacks.length > 0
        ? createRollback(queryClient, rollbacks)
        : () => undefined
  };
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
  const rollbacks: PrescriptionCacheRollback[] = [];

  syncPrescriptionToCache(queryClient, optimisticPrescription, rollbacks);

  return {
    optimisticPrescription,
    rollback:
      rollbacks.length > 0
        ? createRollback(queryClient, rollbacks)
        : () => undefined
  };
}

export function keepOptimisticPrescriptionUpdate(
  _queryClient: QueryClient,
  _snapshot: OptimisticPrescriptionSnapshot,
  _data: UpdatePrescriptionResponse
): void {
  // The mutation returns only an id, so the optimistic read model stays in cache
  // until prescription queries are invalidated and reconciled from Convex.
}
