import { api as convexApi } from '@/lib/convex/api';
import { isConvexQueryKeyForFunctionName } from '@/lib/convex/cache-updates';
import { isLikelyConvexDocumentId } from '@/lib/convex/ids';
import { queries as medicineQueries } from '@/lib/convex/data/medicines/queries';
import type {
  CreateMedicineRequest,
  CreateMedicineResponse,
  GetMedicinesQueryParams,
  MedicationSuggestion,
  MedicationSuggestionListResponse,
  MedicineListItem,
  MedicineListResponse,
  MedicineResponse,
  UpdateMedicineRequest,
  UpdateMedicineResponse
} from '@/lib/convex/data/medicines/types';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const MEDICINE_LIST_QUERY_NAME = getFunctionName(convexApi.medicines.list);
const MEDICINE_SUGGESTIONS_QUERY_NAME = getFunctionName(
  convexApi.medicines.listSuggestions
);
const OPTIMISTIC_MEDICINE_ID_PREFIX = 'optimistic-medicine:';
const RECENTLY_ADDED_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

interface MedicineCacheRollback {
  queryKey: QueryKey;
  previous: unknown;
  optimistic: unknown;
}

export interface OptimisticMedicineSnapshot {
  optimisticMedicine: MedicineResponse | null;
  rollback: () => void;
}

let optimisticMedicineSequence = 0;

function createOptimisticMedicineId(): MedicineResponse['id'] {
  optimisticMedicineSequence += 1;

  return `${OPTIMISTIC_MEDICINE_ID_PREFIX}${Date.now()}:${optimisticMedicineSequence}` as MedicineResponse['id'];
}

export function isOptimisticMedicineId(id: string | null | undefined): boolean {
  return !!id && id.startsWith(OPTIMISTIC_MEDICINE_ID_PREFIX);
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
  rollbacks: MedicineCacheRollback[]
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
  rollbacks: MedicineCacheRollback[],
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

function buildOptimisticMedicine(
  body: CreateMedicineRequest,
  clinicId: MedicineResponse['clinicId'] | null
): MedicineResponse {
  const nowIso = new Date().toISOString();
  const drugName = body.drugName.trim();

  return {
    id: createOptimisticMedicineId(),
    clinicId: (clinicId ?? '') as MedicineResponse['clinicId'],
    name: drugName,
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
  const drugName =
    body.drugName === undefined
      ? medicine.name
      : (normalizeOptionalText(body.drugName) ?? '');

  return {
    ...medicine,
    name: drugName,
    dosage:
      body.dosage === undefined
        ? medicine.dosage
        : normalizeOptionalText(body.dosage),
    route:
      body.route === undefined
        ? medicine.route
        : normalizeOptionalText(body.route),
    frequency:
      body.frequency === undefined
        ? medicine.frequency
        : normalizeOptionalText(body.frequency),
    duration:
      body.duration === undefined
        ? medicine.duration
        : normalizeOptionalText(body.duration),
    specialInstructions:
      body.specialInstructions === undefined
        ? medicine.specialInstructions
        : normalizeOptionalText(body.specialInstructions),
    medicationCount: 1,
    updatedAt: new Date().toISOString()
  };
}

function matchesMedicineSearch(
  medicine: MedicineResponse,
  search: string | undefined
): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  const values = [
    medicine.name,
    medicine.dosage,
    medicine.route,
    medicine.frequency,
    medicine.duration,
    medicine.specialInstructions
  ];

  return values.some((value) =>
    String(value ?? '')
      .toLowerCase()
      .includes(needle)
  );
}

function matchesMedicineTab(
  medicine: MedicineResponse,
  tab: GetMedicinesQueryParams['tab']
): boolean {
  if (tab === undefined) {
    return true;
  }

  return (
    Date.parse(medicine.createdAt) >= Date.now() - RECENTLY_ADDED_WINDOW_MS
  );
}

function matchesMedicineListArgs(
  medicine: MedicineResponse,
  args: GetMedicinesQueryParams,
  isExistingListItem: boolean
): boolean {
  if (!matchesMedicineSearch(medicine, args.search)) {
    return false;
  }
  if (!matchesMedicineTab(medicine, args.tab)) {
    return false;
  }
  if (args.filter && !isExistingListItem) {
    return false;
  }

  return true;
}

function compareStrings(
  left: string | null | undefined,
  right: string | null | undefined,
  order: 'asc' | 'desc'
): number {
  const result = (left ?? '').localeCompare(right ?? '', undefined, {
    sensitivity: 'base'
  });

  return order === 'asc' ? result : -result;
}

function compareNumbers(left: number, right: number, order: 'asc' | 'desc') {
  const result = left - right;

  return order === 'asc' ? result : -result;
}

function sortMedicineListData(
  data: MedicineListItem[],
  args: GetMedicinesQueryParams
): MedicineListItem[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder =
    args.sortOrder ?? (args.sortBy === undefined ? 'desc' : 'asc');

  return [...data].sort((left, right) => {
    switch (sortBy) {
      case 'name':
        return compareStrings(left.name, right.name, sortOrder);
      case 'dosage':
        return compareStrings(left.dosage, right.dosage, sortOrder);
      case 'route':
        return compareStrings(left.route, right.route, sortOrder);
      case 'frequency':
        return compareStrings(left.frequency, right.frequency, sortOrder);
      case 'duration':
        return compareStrings(left.duration, right.duration, sortOrder);
      case 'updatedAt':
        return compareNumbers(
          Date.parse(left.updatedAt),
          Date.parse(right.updatedAt),
          sortOrder
        );
      case 'createdAt':
      default:
        return compareNumbers(
          Date.parse(left.createdAt),
          Date.parse(right.createdAt),
          sortOrder
        );
    }
  });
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

  return {
    ...previous,
    data: sortMedicineListData(data, args)
  };
}

function replaceMedicineInList(
  previous: MedicineListResponse | undefined,
  optimisticMedicineId: string,
  medicine: MedicineResponse,
  args: GetMedicinesQueryParams
): MedicineListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const withoutOptimisticMedicine = {
    ...previous,
    data: previous.data.filter((item) => item.id !== optimisticMedicineId)
  };

  return upsertMedicineInList(withoutOptimisticMedicine, medicine, args);
}

function toMedicationSuggestion(
  medicine: MedicineResponse
): MedicationSuggestion {
  return {
    drugName: medicine.name,
    dosage: medicine.dosage,
    route: medicine.route,
    frequency: medicine.frequency,
    duration: medicine.duration,
    specialInstructions: medicine.specialInstructions
  };
}

function upsertMedicineInSuggestions(
  previous: MedicationSuggestionListResponse | undefined,
  medicine: MedicineResponse
): MedicationSuggestionListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const suggestion = toMedicationSuggestion(medicine);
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
  rollbacks?: MedicineCacheRollback[]
): void {
  const detailQueryKey = getMedicineDetailQueryKey(medicine.id);
  if (detailQueryKey) {
    if (rollbacks) {
      setQueryDataWithRollback(
        queryClient,
        rollbacks,
        detailQueryKey,
        () => medicine
      );
    } else {
      queryClient.setQueryData(detailQueryKey, medicine);
    }
  }

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        MEDICINE_LIST_QUERY_NAME
      ) ||
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        MEDICINE_SUGGESTIONS_QUERY_NAME
      )
  });

  for (const query of queries) {
    if (
      isConvexQueryKeyForFunctionName(query.queryKey, MEDICINE_LIST_QUERY_NAME)
    ) {
      const args = getQueryKeyArgs(query.queryKey);
      if (!args) {
        continue;
      }
      const updater = (previous: MedicineListResponse | undefined) =>
        upsertMedicineInList(
          previous,
          medicine,
          args as GetMedicinesQueryParams
        );

      if (rollbacks) {
        setQueryDataWithRollback(
          queryClient,
          rollbacks,
          query.queryKey,
          updater
        );
      } else {
        queryClient.setQueryData(query.queryKey, updater);
      }
      continue;
    }

    const updater = (previous: MedicationSuggestionListResponse | undefined) =>
      upsertMedicineInSuggestions(previous, medicine);

    if (rollbacks) {
      setQueryDataWithRollback(queryClient, rollbacks, query.queryKey, updater);
    } else {
      queryClient.setQueryData(query.queryKey, updater);
    }
  }
}

function replaceOptimisticMedicineInCache(
  queryClient: QueryClient,
  optimisticMedicineId: string,
  medicine: MedicineResponse
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, MEDICINE_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getQueryKeyArgs(query.queryKey);
    if (!args) {
      continue;
    }

    queryClient.setQueryData<MedicineListResponse>(query.queryKey, (previous) =>
      replaceMedicineInList(
        previous,
        optimisticMedicineId,
        medicine,
        args as GetMedicinesQueryParams
      )
    );
  }

  syncMedicineToCache(queryClient, medicine);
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

  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, MEDICINE_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const list = queryClient.getQueryData<MedicineListResponse>(query.queryKey);
    const medicine = list?.data.find((item) => item.id === medicineId);
    if (medicine) {
      return medicine;
    }
  }

  return null;
}

function createNoopSnapshot(): OptimisticMedicineSnapshot {
  return {
    optimisticMedicine: null,
    rollback: () => undefined
  };
}

export function applyOptimisticMedicineCreate(
  queryClient: QueryClient,
  body: CreateMedicineRequest,
  clinicId: MedicineResponse['clinicId'] | null
): OptimisticMedicineSnapshot {
  const optimisticMedicine = buildOptimisticMedicine(body, clinicId);
  const rollbacks: MedicineCacheRollback[] = [];

  syncMedicineToCache(queryClient, optimisticMedicine, rollbacks);

  return {
    optimisticMedicine,
    rollback:
      rollbacks.length > 0
        ? createRollback(queryClient, rollbacks)
        : () => undefined
  };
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
    return createNoopSnapshot();
  }

  const optimisticMedicine = applyMedicineUpdate(cachedMedicine, body);
  const rollbacks: MedicineCacheRollback[] = [];

  syncMedicineToCache(queryClient, optimisticMedicine, rollbacks);

  return {
    optimisticMedicine,
    rollback:
      rollbacks.length > 0
        ? createRollback(queryClient, rollbacks)
        : () => undefined
  };
}

export function replaceOptimisticMedicineUpdate(
  queryClient: QueryClient,
  _snapshot: OptimisticMedicineSnapshot,
  data: UpdateMedicineResponse
): void {
  syncMedicineToCache(queryClient, data);
}
