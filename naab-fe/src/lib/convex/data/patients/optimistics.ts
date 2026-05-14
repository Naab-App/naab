import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  getConvexQueryArgs,
  getListLimit,
  getRecordId,
  isConvexQueryKey,
  isConvexQueryKeyForFunctionName,
  isFirstPageArgs,
  isOptimisticId,
  isRecord,
  normalizeOptionalText,
  setQueryDataWithOptionalOptimisticRollback,
  syncEntityInConvexListQueries,
  textIncludes,
  updateMatchingConvexQueryDataForFunctionNames,
  updatePaginatedMetaTotal
} from '@/lib/convex/cache-updates';
import type {
  AllergyListItem,
  PatientAllergyItem,
  SetPatientAllergiesRequest
} from '@/lib/convex/data/allergies/types';
import { applyOptimisticPatientFamilyChange } from '@/lib/convex/data/families/optimistics';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import type {
  CreatePatientRequest,
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams,
  PatientFamilySummary,
  PatientListResponse,
  PatientResponse,
  PatientSummaryItem,
  PatientSummaryListResponse,
  UpdatePatientRequest
} from '@/lib/convex/data/patients/types';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const PATIENT_LIST_QUERY_NAME = getFunctionName(convexApi.patients.list);
const PATIENT_SUMMARY_QUERY_NAME = getFunctionName(
  convexApi.patients.getSummary
);
const ALLERGY_LIST_QUERY_NAME = getFunctionName(convexApi.allergies.list);
const PATIENT_ALLERGIES_QUERY_NAME = getFunctionName(
  convexApi.patientAllergies.listForPatient
);
const OPTIMISTIC_PATIENT_ID_PREFIX = 'optimistic-patient:';
const PATIENT_CACHED_LIST_QUERY_NAMES = new Set([
  PATIENT_LIST_QUERY_NAME,
  PATIENT_SUMMARY_QUERY_NAME
]);

const PATIENT_PROFILE_KEYS = [
  'customId',
  'fullName',
  'phone',
  'email',
  'dateOfBirth',
  'age',
  'gender',
  'isChild',
  'address',
  'city',
  'state',
  'postalCode',
  'country',
  'photoUrl',
  'notes',
  'familyId',
  'family',
  'primaryDentistId',
  'userId',
  'createdByUserId',
  'organizationId',
  'linkCode',
  'linkToken',
  'isActive',
  'balance',
  'totalInvoiced',
  'totalPaid',
  'totalUnpaid',
  'availableBalance',
  'visitCount',
  'lastVisitAt',
  'allergies',
  'hasDangerAllergy',
  'createdAt',
  'updatedAt'
] as const satisfies ReadonlyArray<keyof PatientResponse>;

type PatientProfileKey = (typeof PATIENT_PROFILE_KEYS)[number];
type PatientCachePatch = {
  id: string;
  fullName?: string;
} & Partial<Record<PatientProfileKey, unknown>>;

interface PatientAllergiesListResponse {
  data: PatientAllergyItem[];
}

export interface OptimisticPatientCreateSnapshot {
  optimisticPatient: PatientResponse;
  rollback: () => void;
}

interface OptimisticPatientCreateOptions {
  allergyIds?: string[];
}

function setRecordValue(
  original: Record<string, unknown>,
  current: Record<string, unknown>,
  key: string,
  value: unknown
): Record<string, unknown> {
  if (current[key] === value) {
    return current;
  }

  const next = current === original ? { ...current } : current;
  next[key] = value;

  return next;
}

function mergeExistingPatientProfileFields(
  record: Record<string, unknown>,
  patch: PatientCachePatch
): Record<string, unknown> {
  let next = record;

  for (const key of PATIENT_PROFILE_KEYS) {
    if (
      Object.prototype.hasOwnProperty.call(record, key) &&
      Object.prototype.hasOwnProperty.call(patch, key)
    ) {
      next = setRecordValue(record, next, key, patch[key]);
    }
  }

  return next;
}

function syncPatientInRecord(
  value: Record<string, unknown>,
  patch: PatientCachePatch
): Record<string, unknown> {
  let next = value;

  for (const [key, child] of Object.entries(value)) {
    const syncedChild = syncPatientInCachedValue(child, patch);
    if (syncedChild !== child) {
      next = setRecordValue(value, next, key, syncedChild);
    }
  }

  if (getRecordId(next) === patch.id) {
    next = mergeExistingPatientProfileFields(next, patch);
  }

  if (next.patientId === patch.id) {
    if (typeof next.patientName === 'string' && patch.fullName) {
      next = setRecordValue(value, next, 'patientName', patch.fullName);
    }

    if (isRecord(next.patient)) {
      const syncedPatient = mergeExistingPatientProfileFields(
        next.patient,
        patch
      );
      if (syncedPatient !== next.patient) {
        next = setRecordValue(value, next, 'patient', syncedPatient);
      }
    }
  }

  return next;
}

function syncPatientInCachedValue(
  value: unknown,
  patch: PatientCachePatch
): unknown {
  if (Array.isArray(value)) {
    let didChange = false;
    const data = value.map((entry) => {
      const syncedEntry = syncPatientInCachedValue(entry, patch);
      if (syncedEntry !== entry) {
        didChange = true;
      }

      return syncedEntry;
    });

    return didChange ? data : value;
  }

  if (!isRecord(value)) {
    return value;
  }

  const syncedRecord = syncPatientInRecord(value, patch);

  return syncedRecord === value ? value : syncedRecord;
}

function syncPatientAcrossConvexQueries(
  queryClient: QueryClient,
  patch: PatientCachePatch
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isConvexQueryKey(query.queryKey)
  });

  for (const query of queries) {
    queryClient.setQueryData(query.queryKey, (previous) =>
      syncPatientInCachedValue(previous, patch)
    );
  }
}

function applyPatientPatchAcrossConvexQueries(
  queryClient: QueryClient,
  patch: PatientCachePatch
): OptimisticCacheRollback[] {
  const rollbacks: OptimisticCacheRollback[] = [];
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isConvexQueryKey(query.queryKey)
  });

  for (const query of queries) {
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      query.queryKey,
      (previous) => syncPatientInCachedValue(previous, patch),
      rollbacks
    );
  }

  return rollbacks;
}

function toPatientProfilePatch(patient: PatientResponse): PatientCachePatch {
  const patch: PatientCachePatch = { id: patient.id };
  const mutablePatch = patch as Record<PatientProfileKey, unknown>;

  for (const key of PATIENT_PROFILE_KEYS) {
    mutablePatch[key] = patient[key];
  }

  return patch;
}

function createOptimisticPatientId(): PatientResponse['id'] {
  return createOptimisticId(
    OPTIMISTIC_PATIENT_ID_PREFIX
  ) as PatientResponse['id'];
}

export function isOptimisticPatientId(id: string | null | undefined): boolean {
  return isOptimisticId(id, OPTIMISTIC_PATIENT_ID_PREFIX);
}

function toCreateText(value: string | null | undefined): string | null {
  return normalizeOptionalText(value) ?? null;
}

function calculateAge(dateOfBirth: string | null, now: Date): number | null {
  if (!dateOfBirth) {
    return null;
  }

  const birthDate = new Date(dateOfBirth);
  if (Number.isNaN(birthDate.getTime())) {
    return null;
  }

  let age = now.getFullYear() - birthDate.getFullYear();
  const monthDelta = now.getMonth() - birthDate.getMonth();
  if (
    monthDelta < 0 ||
    (monthDelta === 0 && now.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }

  return age >= 0 ? age : null;
}

function buildOptimisticPatient(body: CreatePatientRequest): PatientResponse {
  const now = new Date();
  const nowIso = now.toISOString();
  const dateOfBirth = body.dateOfBirth ?? null;

  return {
    id: createOptimisticPatientId(),
    customId: toCreateText(body.customId),
    fullName: body.fullName.trim(),
    phone: toCreateText(body.phone),
    email: toCreateText(body.email),
    dateOfBirth,
    age: calculateAge(dateOfBirth, now),
    gender: body.gender ?? null,
    isChild: body.isChild ?? false,
    address: toCreateText(body.address),
    city: toCreateText(body.city),
    state: toCreateText(body.state),
    postalCode: toCreateText(body.postalCode),
    country: toCreateText(body.country),
    photoUrl: toCreateText(body.photoUrl),
    notes: body.notes ?? null,
    familyId: (body.familyId ?? null) as PatientResponse['familyId'],
    family: null,
    primaryDentistId: (body.primaryDentistId ??
      null) as PatientResponse['primaryDentistId'],
    userId: null,
    createdByUserId: null,
    organizationId: '' as PatientResponse['organizationId'],
    linkCode: '',
    linkToken: '',
    isActive: true,
    balance: 0,
    totalInvoiced: 0,
    totalPaid: 0,
    totalUnpaid: 0,
    availableBalance: 0,
    visitCount: 0,
    lastVisitAt: null,
    allergies: [],
    hasDangerAllergy: false,
    createdAt: nowIso,
    updatedAt: nowIso
  };
}

function matchesPatientSearch(patient: PatientResponse, search?: string) {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return (
    textIncludes(patient.fullName, needle) ||
    textIncludes(patient.phone, needle) ||
    textIncludes(patient.email, needle) ||
    textIncludes(patient.customId, needle)
  );
}

function matchesPatientListArgs(
  patient: PatientResponse,
  args: GetPatientsQueryParams
): boolean {
  if (!isFirstPageArgs(args)) {
    return false;
  }
  if (args.filter || args.activityFilter === 'recently_visited') {
    return false;
  }
  if (args.activityFilter === 'idle') {
    return false;
  }
  if (args.isActive !== undefined && args.isActive !== patient.isActive) {
    return false;
  }
  if (args.gender && args.gender !== patient.gender) {
    return false;
  }
  if (args.familyId && args.familyId !== patient.familyId) {
    return false;
  }
  if (
    args.primaryDentistId &&
    args.primaryDentistId !== patient.primaryDentistId
  ) {
    return false;
  }

  return matchesPatientSearch(patient, args.search);
}

function getPatientSortValue(
  patient: PatientResponse,
  sortBy: GetPatientsQueryParams['sortBy']
): number | string {
  switch (sortBy) {
    case 'fullName':
      return patient.fullName.toLowerCase();
    case 'familyName':
      return patient.family?.name?.toLowerCase() ?? '';
    case 'gender':
      return patient.gender ?? '';
    case 'phone':
      return patient.phone ?? '';
    case 'totalInvoiced':
      return patient.totalInvoiced;
    case 'totalPaid':
      return patient.totalPaid;
    case 'totalUnpaid':
      return patient.totalUnpaid;
    case 'availableBalance':
      return patient.availableBalance;
    case 'isActive':
      return Number(patient.isActive);
    case 'lastVisitAt':
      return patient.lastVisitAt ? Date.parse(patient.lastVisitAt) : 0;
    case 'createdAt':
    default:
      return Date.parse(patient.createdAt);
  }
}

function sortPatientListData(
  data: PatientResponse[],
  args: GetPatientsQueryParams
): PatientResponse[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder = args.sortOrder ?? 'desc';

  return [...data].sort((left, right) => {
    const leftValue = getPatientSortValue(left, sortBy);
    const rightValue = getPatientSortValue(right, sortBy);
    const comparison =
      typeof leftValue === 'number' && typeof rightValue === 'number'
        ? leftValue - rightValue
        : String(leftValue).localeCompare(String(rightValue));

    return sortOrder === 'asc' ? comparison : -comparison;
  });
}

function upsertOptimisticPatientInList(
  previous: PatientListResponse | undefined,
  patient: PatientResponse,
  args: GetPatientsQueryParams
): PatientListResponse | undefined {
  if (!previous || !matchesPatientListArgs(patient, args)) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (item) => item.id === patient.id
  );
  const mergedData =
    existingIndex === -1
      ? [patient, ...previous.data]
      : previous.data.map((item) => (item.id === patient.id ? patient : item));
  const limit = getListLimit(args, previous.meta, mergedData.length);
  const data = sortPatientListData(mergedData, args).slice(0, limit);
  const metaDelta = existingIndex === -1 ? 1 : 0;

  return {
    ...previous,
    data,
    meta: updatePaginatedMetaTotal(
      previous.meta,
      metaDelta
    ) as PatientListResponse['meta']
  };
}

function matchesPatientSummaryArgs(
  patient: PatientResponse,
  args: GetPatientsSummaryQueryParams
): boolean {
  return isFirstPageArgs(args) && matchesPatientSearch(patient, args.search);
}

function sortPatientSummaryData(
  data: PatientSummaryItem[]
): PatientSummaryItem[] {
  return [...data].sort((left, right) =>
    left.fullName.localeCompare(right.fullName)
  );
}

function upsertOptimisticPatientInSummary(
  previous: PatientSummaryListResponse | undefined,
  patient: PatientResponse,
  args: GetPatientsSummaryQueryParams
): PatientSummaryListResponse | undefined {
  if (!previous || !matchesPatientSummaryArgs(patient, args)) {
    return previous;
  }

  const summary = toPatientSummaryItem(patient);
  const existingIndex = previous.data.findIndex(
    (item) => item.id === patient.id
  );
  const mergedData =
    existingIndex === -1
      ? [summary, ...previous.data]
      : previous.data.map((item) => (item.id === patient.id ? summary : item));
  const limit = getListLimit(args, previous.meta, mergedData.length);
  const data = sortPatientSummaryData(mergedData).slice(0, limit);
  const metaDelta = existingIndex === -1 ? 1 : 0;

  return {
    ...previous,
    data,
    meta: updatePaginatedMetaTotal(
      previous.meta,
      metaDelta
    ) as PatientSummaryListResponse['meta']
  };
}

function upsertPatientInCachedLists(
  queryClient: QueryClient,
  patient: PatientResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryDataForFunctionNames<
    PatientListResponse | PatientSummaryListResponse
  >(
    queryClient,
    PATIENT_CACHED_LIST_QUERY_NAMES,
    (previous, args, _queryKey, queryName) => {
      if (!args) {
        return previous;
      }

      if (queryName === PATIENT_LIST_QUERY_NAME) {
        return upsertOptimisticPatientInList(
          previous as PatientListResponse | undefined,
          patient,
          args as GetPatientsQueryParams
        );
      }

      return upsertOptimisticPatientInSummary(
        previous as PatientSummaryListResponse | undefined,
        patient,
        args as GetPatientsSummaryQueryParams
      );
    },
    rollbacks
  );
}

function isPatientAllergiesQueryForPatient(
  queryKey: readonly unknown[],
  patientId: string
): boolean {
  if (
    !isConvexQueryKeyForFunctionName(queryKey, PATIENT_ALLERGIES_QUERY_NAME)
  ) {
    return false;
  }

  const args = getConvexQueryArgs(queryKey);

  return String(args?.patientId ?? '') === patientId;
}

function isListResponse<TItem>(
  value: unknown
): value is { data: TItem[]; meta?: unknown } {
  return isRecord(value) && Array.isArray(value.data);
}

function isAllergyListItem(value: unknown): value is AllergyListItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string'
  );
}

function getCachedAllergiesById(
  queryClient: QueryClient
): Map<string, AllergyListItem> {
  const allergiesById = new Map<string, AllergyListItem>();
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, ALLERGY_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const value = query.state.data;
    if (!isListResponse<unknown>(value)) {
      continue;
    }

    for (const item of value.data) {
      if (isAllergyListItem(item)) {
        allergiesById.set(item.id, item);
      }
    }
  }

  return allergiesById;
}

function getExistingPatientAllergiesByAllergyId(
  queryClient: QueryClient,
  patientId: string
): Map<string, PatientAllergyItem> {
  const existingByAllergyId = new Map<string, PatientAllergyItem>();
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isPatientAllergiesQueryForPatient(query.queryKey, patientId)
  });

  for (const query of queries) {
    const value = query.state.data;
    if (!isListResponse<PatientAllergyItem>(value)) {
      continue;
    }

    for (const item of value.data) {
      existingByAllergyId.set(String(item.allergyId), item);
    }
  }

  return existingByAllergyId;
}

function sortPatientAllergies(
  allergies: PatientAllergyItem[]
): PatientAllergyItem[] {
  return [...allergies].sort((left, right) => {
    if (left.dangerLevel !== right.dangerLevel) {
      return left.dangerLevel === 'danger' ? -1 : 1;
    }

    return left.name.localeCompare(right.name, undefined, {
      sensitivity: 'base'
    });
  });
}

function toOptimisticPatientAllergyItems(
  queryClient: QueryClient,
  patientId: string,
  allergyIds: string[]
): PatientAllergyItem[] {
  const existingByAllergyId = getExistingPatientAllergiesByAllergyId(
    queryClient,
    patientId
  );
  const allergiesById = getCachedAllergiesById(queryClient);
  const seen = new Set<string>();
  const items: PatientAllergyItem[] = [];

  for (const allergyId of allergyIds) {
    if (seen.has(allergyId)) {
      continue;
    }
    seen.add(allergyId);

    const existing = existingByAllergyId.get(allergyId);
    if (existing) {
      items.push(existing);
      continue;
    }

    const allergy = allergiesById.get(allergyId);
    items.push({
      id: `optimistic:${patientId}:${allergyId}` as PatientAllergyItem['id'],
      allergyId: allergyId as PatientAllergyItem['allergyId'],
      name: allergy?.name ?? '',
      description: allergy?.description ?? null,
      dangerLevel: (allergy?.dangerLevel ??
        'normal') as PatientAllergyItem['dangerLevel']
    });
  }

  return sortPatientAllergies(items);
}

function toPatientAllergyProfilePatch(
  patientId: string,
  allergies: PatientAllergyItem[]
): PatientCachePatch {
  return {
    id: patientId,
    allergies,
    hasDangerAllergy: allergies.some(
      (allergy) => allergy.dangerLevel === 'danger'
    )
  };
}

function applyPatientCachePatch(
  queryClient: QueryClient,
  patch: PatientCachePatch
): (() => void) | null {
  const rollbacks = applyPatientPatchAcrossConvexQueries(queryClient, patch);
  if (rollbacks.length === 0) {
    return null;
  }

  return createOptimisticCacheRollback(queryClient, rollbacks);
}

function syncPatientAllergyQueries(
  queryClient: QueryClient,
  patientId: string,
  allergies: PatientAllergyItem[],
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isPatientAllergiesQueryForPatient(query.queryKey, patientId)
  });

  for (const query of queries) {
    setQueryDataWithOptionalOptimisticRollback<PatientAllergiesListResponse>(
      queryClient,
      query.queryKey,
      (previous) => {
        if (!isListResponse<PatientAllergyItem>(previous)) {
          return previous;
        }

        return {
          ...previous,
          data: allergies
        };
      },
      rollbacks
    );
  }
}

function removePatientAllergyFromList(
  previous: PatientAllergiesListResponse | undefined,
  allergyId: string
): PatientAllergiesListResponse | undefined {
  if (!isListResponse<PatientAllergyItem>(previous)) {
    return previous;
  }

  const data = previous.data.filter(
    (allergy) => String(allergy.allergyId) !== allergyId
  );
  if (data.length === previous.data.length) {
    return previous;
  }

  return {
    ...previous,
    data
  };
}

export function removeAllergyFromPatientsCache(
  queryClient: QueryClient,
  allergyId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        PATIENT_ALLERGIES_QUERY_NAME
      )
  });

  for (const query of queries) {
    const previous = query.state.data;
    const next = removePatientAllergyFromList(
      previous as PatientAllergiesListResponse | undefined,
      allergyId
    );
    if (!next || next === previous) {
      continue;
    }

    setQueryDataWithOptionalOptimisticRollback<PatientAllergiesListResponse>(
      queryClient,
      query.queryKey,
      (current) => removePatientAllergyFromList(current, allergyId),
      rollbacks
    );

    const patientId = getConvexQueryArgs(query.queryKey)?.patientId;
    if (typeof patientId === 'string') {
      const patch = toPatientAllergyProfilePatch(
        patientId,
        sortPatientAllergies(next.data)
      );
      if (rollbacks) {
        rollbacks.push(
          ...applyPatientPatchAcrossConvexQueries(queryClient, patch)
        );
      } else {
        syncPatientAcrossConvexQueries(queryClient, patch);
      }
    }
  }
}

function toOptimisticPatientPatch(
  patientId: string,
  body: UpdatePatientRequest
): PatientCachePatch | null {
  const patch: PatientCachePatch = { id: patientId };

  if (body.fullName !== undefined) {
    patch.fullName = body.fullName.trim();
  }

  if (body.customId !== undefined) {
    patch.customId = normalizeOptionalText(body.customId);
  }

  if (body.phone !== undefined) {
    patch.phone = normalizeOptionalText(body.phone);
  }

  if (body.email !== undefined) {
    patch.email = normalizeOptionalText(body.email);
  }

  if (body.dateOfBirth !== undefined) {
    patch.dateOfBirth = body.dateOfBirth;
  }

  if (body.gender !== undefined) {
    patch.gender = body.gender;
  }

  if (body.isChild !== undefined) {
    patch.isChild = body.isChild;
  }

  if (body.address !== undefined) {
    patch.address = normalizeOptionalText(body.address);
  }

  if (body.city !== undefined) {
    patch.city = normalizeOptionalText(body.city);
  }

  if (body.state !== undefined) {
    patch.state = normalizeOptionalText(body.state);
  }

  if (body.postalCode !== undefined) {
    patch.postalCode = normalizeOptionalText(body.postalCode);
  }

  if (body.country !== undefined) {
    patch.country = normalizeOptionalText(body.country);
  }

  if (body.photoUrl !== undefined) {
    patch.photoUrl = normalizeOptionalText(body.photoUrl);
  }

  if (body.notes !== undefined) {
    patch.notes = body.notes === null ? null : body.notes;
  }

  if (body.primaryDentistId !== undefined) {
    patch.primaryDentistId = body.primaryDentistId;
  }

  if (body.isActive !== undefined) {
    patch.isActive = body.isActive;
  }

  return Object.keys(patch).length > 1 ? patch : null;
}

function toPatientSummaryItem(patient: PatientResponse): PatientSummaryItem {
  return {
    id: patient.id,
    customId: patient.customId,
    fullName: patient.fullName,
    photoUrl: patient.photoUrl
  };
}

export function applyOptimisticPatientCreate(
  queryClient: QueryClient,
  body: CreatePatientRequest,
  options?: OptimisticPatientCreateOptions
): OptimisticPatientCreateSnapshot {
  const optimisticPatient = buildOptimisticPatient(body);
  const rollbacks: OptimisticCacheRollback[] = [];
  const allergyIds = options?.allergyIds?.filter(Boolean) ?? [];

  if (allergyIds.length > 0) {
    const allergies = toOptimisticPatientAllergyItems(
      queryClient,
      optimisticPatient.id,
      allergyIds
    );
    optimisticPatient.allergies = allergies;
    optimisticPatient.hasDangerAllergy = allergies.some(
      (allergy) => allergy.dangerLevel === 'danger'
    );
  }

  upsertPatientInCachedLists(queryClient, optimisticPatient, rollbacks);

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticPatient
  });
}

export function replaceOptimisticPatientCreate(
  queryClient: QueryClient,
  snapshot: OptimisticPatientCreateSnapshot,
  patient: PatientResponse
): void {
  snapshot.rollback();
  syncPatientToCache(queryClient, patient);
  upsertPatientInCachedLists(queryClient, patient);
}

export function syncPatientToCache(
  queryClient: QueryClient,
  patient: PatientResponse
): void {
  queryClient.setQueryData(patientQueries.detail(patient.id).queryKey, patient);
  syncEntityInConvexListQueries<PatientResponse>(
    queryClient,
    PATIENT_LIST_QUERY_NAME,
    patient
  );
  syncEntityInConvexListQueries<PatientSummaryItem>(
    queryClient,
    PATIENT_SUMMARY_QUERY_NAME,
    toPatientSummaryItem(patient)
  );
  syncPatientAcrossConvexQueries(queryClient, toPatientProfilePatch(patient));
}

export function applyOptimisticPatientUpdate(
  queryClient: QueryClient,
  patientId: string,
  body: UpdatePatientRequest
): (() => void) | null {
  const patch = toOptimisticPatientPatch(patientId, body);
  const rollbackFamilyUpdate =
    body.familyId !== undefined
      ? applyOptimisticPatientFamilyChange(
          queryClient,
          patientId,
          body.familyId
        )
      : null;
  const rollbackPatientUpdate = patch
    ? applyPatientCachePatch(queryClient, patch)
    : null;

  if (!rollbackPatientUpdate && !rollbackFamilyUpdate) {
    return null;
  }

  return () => {
    rollbackPatientUpdate?.();
    rollbackFamilyUpdate?.();
  };
}

export function applyOptimisticPatientBalanceRefund(
  queryClient: QueryClient,
  patientId: string,
  amount: number
): (() => void) | null {
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const patient = queryClient.getQueryData<PatientResponse>(
    patientQueries.detail(patientId).queryKey
  );
  if (!patient) {
    return null;
  }

  const nextBalance = patient.balance - amount;

  return applyPatientCachePatch(queryClient, {
    id: patientId,
    balance: nextBalance,
    availableBalance: Math.max(nextBalance, 0),
    updatedAt: new Date().toISOString()
  });
}

export function applyOptimisticPatientFamilyUpdate(
  queryClient: QueryClient,
  patientId: string,
  family: PatientFamilySummary | null,
  options?: { syncFamily?: boolean }
): (() => void) | null {
  const rollbackFamilyUpdate =
    options?.syncFamily === false
      ? null
      : applyOptimisticPatientFamilyChange(
          queryClient,
          patientId,
          family?.id ?? null
        );
  const rollbackPatientUpdate = applyPatientCachePatch(queryClient, {
    id: patientId,
    familyId: family?.id ?? null,
    family
  });

  if (!rollbackPatientUpdate && !rollbackFamilyUpdate) {
    return null;
  }

  return () => {
    rollbackPatientUpdate?.();
    rollbackFamilyUpdate?.();
  };
}

export function syncPatientAllergiesToCache(
  queryClient: QueryClient,
  patientId: string,
  allergies: PatientAllergyItem[]
): void {
  const sortedAllergies = sortPatientAllergies(allergies);
  syncPatientAllergyQueries(queryClient, patientId, sortedAllergies);
  syncPatientAcrossConvexQueries(
    queryClient,
    toPatientAllergyProfilePatch(patientId, sortedAllergies)
  );
}

export function applyOptimisticPatientAllergiesUpdate(
  queryClient: QueryClient,
  patientId: string,
  body: SetPatientAllergiesRequest
): (() => void) | null {
  const allergies = toOptimisticPatientAllergyItems(
    queryClient,
    patientId,
    body.allergyIds
  );
  const rollbacks: OptimisticCacheRollback[] = [];

  syncPatientAllergyQueries(queryClient, patientId, allergies, rollbacks);
  rollbacks.push(
    ...applyPatientPatchAcrossConvexQueries(
      queryClient,
      toPatientAllergyProfilePatch(patientId, allergies)
    )
  );

  if (rollbacks.length === 0) {
    return null;
  }

  return createOptimisticCacheRollback(queryClient, rollbacks);
}
