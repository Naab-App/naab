import { api as convexApi } from '@/lib/convex/api';
import { queries as medicineQueries } from '@/lib/convex/data/medicines/queries';
import type {
  CreateMedicineRequest,
  CreateMedicineResponse,
  GetMedicinesQueryParams,
  MedicationSuggestionListResponse,
  MedicineListItem,
  MedicineListResponse,
  MedicineResponse,
  UpdateMedicineRequest,
  UpdateMedicineResponse
} from '@/lib/convex/data/medicines/types';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import {
  type OptimisticCacheRollback,
  compareNumbersByOrder,
  compareOptionalStrings,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  createOptionalOptimisticCacheRollback,
  isConvexQueryKeyForFunctionName,
  normalizeOptionalText,
  setQueryDataWithOptionalOptimisticRollback,
  textIncludes,
  updateMatchingConvexQueryData
} from '@/lib/convex/optimistics';
import { RECENTLY_ADDED_WINDOW_MS } from '@naab/shared/clinical';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const MEDICINE_LIST_QUERY_NAME = getFunctionName(convexApi.medicines.list);
const MEDICINE_SUGGESTIONS_QUERY_NAME = getFunctionName(
  convexApi.medicines.listSuggestions
);
const OPTIMISTIC_MEDICINE_ID_PREFIX = 'optimistic-medicine:';

interface OptimisticMedicineSnapshot {
  optimisticMedicine: MedicineResponse | null;
  rollback: () => void;
}

interface OptimisticMedicineDeleteSnapshot {
  rollback: () => void;
}

function pickMedicineText(
  bodyValue: string | null | undefined,
  current: string | null
): string | null {
  return bodyValue === undefined ? current : normalizeOptionalText(bodyValue);
}

function buildOptimisticMedicine(
  body: CreateMedicineRequest,
  clinicId: MedicineResponse['clinicId'] | null
): MedicineResponse {
  const nowIso = new Date().toISOString();

  return {
    id: createOptimisticId(
      OPTIMISTIC_MEDICINE_ID_PREFIX
    ) as MedicineResponse['id'],
    clinicId: (clinicId ?? '') as MedicineResponse['clinicId'],
    name: body.drugName.trim(),
    dosage: normalizeOptionalText(body.dosage),
    route: normalizeOptionalText(body.route),
    frequency: normalizeOptionalText(body.frequency),
    duration: normalizeOptionalText(body.duration),
    specialInstructions: normalizeOptionalText(body.specialInstructions),
    medicationCount: 1,
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function applyMedicineUpdate(
  medicine: MedicineResponse,
  body: UpdateMedicineRequest
): MedicineResponse {
  return {
    ...medicine,
    name:
      body.drugName === undefined
        ? medicine.name
        : (normalizeOptionalText(body.drugName) ?? ''),
    dosage: pickMedicineText(body.dosage, medicine.dosage),
    route: pickMedicineText(body.route, medicine.route),
    frequency: pickMedicineText(body.frequency, medicine.frequency),
    duration: pickMedicineText(body.duration, medicine.duration),
    specialInstructions: pickMedicineText(
      body.specialInstructions,
      medicine.specialInstructions
    ),
    medicationCount: 1,
    updatedAt: new Date().toISOString()
  };
}

function matchesMedicineListArgs(
  medicine: MedicineResponse,
  args: GetMedicinesQueryParams,
  isExistingListItem: boolean
): boolean {
  const needle = args.search?.trim().toLowerCase();
  if (
    needle &&
    ![
      medicine.name,
      medicine.dosage,
      medicine.route,
      medicine.frequency,
      medicine.duration,
      medicine.specialInstructions
    ].some((value) => textIncludes(String(value ?? ''), needle))
  ) {
    return false;
  }
  if (
    args.tab !== undefined &&
    Date.parse(medicine.createdAt) < Date.now() - RECENTLY_ADDED_WINDOW_MS
  ) {
    return false;
  }

  return !(args.filter && !isExistingListItem);
}

function sortMedicineListData(
  data: MedicineListItem[],
  args: GetMedicinesQueryParams
): MedicineListItem[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder =
    args.sortOrder ?? (args.sortBy === undefined ? 'desc' : 'asc');

  return [...data].sort((left, right) =>
    sortBy === 'updatedAt' || sortBy === 'createdAt'
      ? compareNumbersByOrder(
          Date.parse(left[sortBy]),
          Date.parse(right[sortBy]),
          sortOrder
        )
      : compareOptionalStrings(left[sortBy], right[sortBy], sortOrder)
  );
}

function upsertMedicineInList(
  previous: MedicineListResponse | undefined,
  medicine: MedicineResponse,
  args: GetMedicinesQueryParams
): MedicineListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (item) => item.id === medicine.id
  );
  const shouldInclude = matchesMedicineListArgs(
    medicine,
    args,
    existingIndex !== -1
  );

  if (!shouldInclude) {
    return existingIndex === -1
      ? previous
      : {
          ...previous,
          data: previous.data.filter((item) => item.id !== medicine.id)
        };
  }

  const data =
    existingIndex === -1
      ? [medicine, ...previous.data]
      : previous.data.map((item) =>
          item.id === medicine.id ? medicine : item
        );

  return { ...previous, data: sortMedicineListData(data, args) };
}

function replaceMedicineInList(
  previous: MedicineListResponse | undefined,
  optimisticMedicineId: string,
  medicine: MedicineResponse,
  args: GetMedicinesQueryParams
): MedicineListResponse | undefined {
  return previous
    ? upsertMedicineInList(
        {
          ...previous,
          data: previous.data.filter((item) => item.id !== optimisticMedicineId)
        },
        medicine,
        args
      )
    : previous;
}

function removeMedicineFromList(
  previous: MedicineListResponse | undefined,
  medicineId: string
): MedicineListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const data = previous.data.filter((medicine) => medicine.id !== medicineId);

  return data.length === previous.data.length
    ? previous
    : { ...previous, data };
}

function upsertMedicineInSuggestions(
  previous: MedicationSuggestionListResponse | undefined,
  medicine: MedicineResponse
): MedicationSuggestionListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const suggestion = {
    drugName: medicine.name,
    dosage: medicine.dosage,
    route: medicine.route,
    frequency: medicine.frequency,
    duration: medicine.duration,
    specialInstructions: medicine.specialInstructions
  };
  const normalizedDrugName = suggestion.drugName.trim().toLowerCase();
  const existingIndex = previous.data.findIndex(
    (item) => item.drugName.trim().toLowerCase() === normalizedDrugName
  );
  const data =
    existingIndex === -1
      ? [suggestion, ...previous.data]
      : previous.data.map((item, index) =>
          index === existingIndex ? suggestion : item
        );

  return {
    ...previous,
    data: [...data].sort((left, right) =>
      left.drugName.localeCompare(right.drugName)
    )
  };
}

function getMedicineDetailQueryKey(medicineId: string) {
  return isLikelyConvexDocumentId(medicineId)
    ? medicineQueries.detail(medicineId).queryKey
    : null;
}

function syncMedicineToCache(
  queryClient: QueryClient,
  medicine: MedicineResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getMedicineDetailQueryKey(medicine.id);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      detailQueryKey,
      () => medicine,
      rollbacks
    );
  }

  updateMatchingConvexQueryData<MedicineListResponse>(
    queryClient,
    MEDICINE_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? upsertMedicineInList(
            previous,
            medicine,
            args as GetMedicinesQueryParams
          )
        : previous,
    rollbacks
  );
  updateMatchingConvexQueryData<MedicationSuggestionListResponse>(
    queryClient,
    MEDICINE_SUGGESTIONS_QUERY_NAME,
    (previous) => upsertMedicineInSuggestions(previous, medicine),
    rollbacks
  );
}

function replaceOptimisticMedicineInCache(
  queryClient: QueryClient,
  optimisticMedicineId: string,
  medicine: MedicineResponse
): void {
  updateMatchingConvexQueryData<MedicineListResponse>(
    queryClient,
    MEDICINE_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? replaceMedicineInList(
            previous,
            optimisticMedicineId,
            medicine,
            args as GetMedicinesQueryParams
          )
        : previous
  );
  syncMedicineToCache(queryClient, medicine);
}

function removeMedicineFromCache(
  queryClient: QueryClient,
  medicineId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const detailQueryKey = getMedicineDetailQueryKey(medicineId);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<MedicineResponse | undefined>(
      queryClient,
      detailQueryKey,
      () => undefined,
      rollbacks
    );
  }

  updateMatchingConvexQueryData<MedicineListResponse>(
    queryClient,
    MEDICINE_LIST_QUERY_NAME,
    (previous) => removeMedicineFromList(previous, medicineId),
    rollbacks
  );
}

function getMedicineFromCache(
  queryClient: QueryClient,
  medicineId: string
): MedicineResponse | null {
  const detailQueryKey = getMedicineDetailQueryKey(medicineId);
  if (detailQueryKey) {
    const detail = queryClient.getQueryData<MedicineResponse>(detailQueryKey);
    if (detail) {
      return detail;
    }
  }

  for (const query of queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, MEDICINE_LIST_QUERY_NAME)
  })) {
    const medicine = queryClient
      .getQueryData<MedicineListResponse>(query.queryKey)
      ?.data.find((item) => item.id === medicineId);
    if (medicine) {
      return medicine;
    }
  }

  return null;
}

const NOOP_MEDICINE_SNAPSHOT: OptimisticMedicineSnapshot = {
  optimisticMedicine: null,
  rollback: () => undefined
};

export function applyOptimisticMedicineCreate(
  queryClient: QueryClient,
  body: CreateMedicineRequest,
  clinicId: MedicineResponse['clinicId'] | null
): OptimisticMedicineSnapshot {
  const optimisticMedicine = buildOptimisticMedicine(body, clinicId);
  const rollbacks: OptimisticCacheRollback[] = [];
  syncMedicineToCache(queryClient, optimisticMedicine, rollbacks);

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticMedicine
  });
}

export function replaceOptimisticMedicineCreate(
  queryClient: QueryClient,
  snapshot: OptimisticMedicineSnapshot,
  data: CreateMedicineResponse
): void {
  if (!snapshot.optimisticMedicine) {
    return;
  }

  snapshot.rollback();
  replaceOptimisticMedicineInCache(
    queryClient,
    snapshot.optimisticMedicine.id,
    data
  );
}

export function applyOptimisticMedicineUpdate(
  queryClient: QueryClient,
  medicineId: string,
  body: UpdateMedicineRequest
): OptimisticMedicineSnapshot {
  const cachedMedicine = getMedicineFromCache(queryClient, medicineId);
  if (!cachedMedicine) {
    return NOOP_MEDICINE_SNAPSHOT;
  }

  const optimisticMedicine = applyMedicineUpdate(cachedMedicine, body);
  const rollbacks: OptimisticCacheRollback[] = [];
  syncMedicineToCache(queryClient, optimisticMedicine, rollbacks);

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticMedicine
  });
}

export function replaceOptimisticMedicineUpdate(
  queryClient: QueryClient,
  _snapshot: OptimisticMedicineSnapshot,
  data: UpdateMedicineResponse
): void {
  syncMedicineToCache(queryClient, data);
}

export function applyOptimisticMedicineDelete(
  queryClient: QueryClient,
  medicineId: string
): OptimisticMedicineDeleteSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  removeMedicineFromCache(queryClient, medicineId, rollbacks);

  return {
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

export function replaceOptimisticMedicineDelete(
  queryClient: QueryClient,
  medicineId: string
): void {
  removeMedicineFromCache(queryClient, medicineId);
}
