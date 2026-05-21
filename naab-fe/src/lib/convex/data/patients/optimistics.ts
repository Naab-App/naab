import { api as convexApi } from '@/lib/convex/api';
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
import {
  applyStatImpacts,
  buildDashboardPatientCreateImpact,
  mergeStatSnapshotIntoRollback
} from '@/lib/convex/data/statistics/optimistics';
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
} from '@/lib/convex/optimistics';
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
const UPDATE_OPTIONAL_TEXT_KEYS = [
  'customId',
  'phone',
  'email',
  'address',
  'city',
  'state',
  'postalCode',
  'country',
  'photoUrl'
] as const satisfies ReadonlyArray<keyof UpdatePatientRequest>;
const PATIENT_SORT_GETTERS: Record<
  NonNullable<GetPatientsQueryParams['sortBy']>,
  (patient: PatientResponse) => number | string
> = {
  fullName: (patient) => patient.fullName.toLowerCase(),
  familyName: (patient) => patient.family?.name?.toLowerCase() ?? '',
  gender: (patient) => patient.gender ?? '',
  phone: (patient) => patient.phone ?? '',
  totalInvoiced: (patient) => patient.totalInvoiced,
  totalPaid: (patient) => patient.totalPaid,
  totalUnpaid: (patient) => patient.totalUnpaid,
  availableBalance: (patient) => patient.availableBalance,
  lastVisitAt: (patient) =>
    patient.lastVisitAt ? Date.parse(patient.lastVisitAt) : 0,
  createdAt: (patient) => Date.parse(patient.createdAt)
};

type PatientProfileKey = (typeof PATIENT_PROFILE_KEYS)[number];
type PatientCachePatch = { id: string; fullName?: string } & Partial<
  Record<PatientProfileKey, unknown>
>;
interface PaginatedPatientCache<T> {
  data: T[];
  meta: PatientListResponse['meta'];
}

interface OptimisticPatientCreateSnapshot {
  optimisticPatient: PatientResponse;
  rollback: () => void;
}

interface OptimisticPatientCreateOptions {
  allergyIds?: string[];
}

function hasOwn(object: object, key: PropertyKey): boolean {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function setRecordValue(
  original: Record<string, unknown>,
  current: Record<string, unknown>,
  key: string,
  value: unknown
): Record<string, unknown> {
  if (current[key] === value) return current;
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
    if (hasOwn(record, key) && hasOwn(patch, key)) {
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
    if (syncedChild !== child)
      next = setRecordValue(value, next, key, syncedChild);
  }
  if (getRecordId(next) === patch.id)
    next = mergeExistingPatientProfileFields(next, patch);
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
      if (syncedEntry !== entry) didChange = true;

      return syncedEntry;
    });

    return didChange ? data : value;
  }
  if (!isRecord(value)) return value;
  const syncedRecord = syncPatientInRecord(value, patch);

  return syncedRecord === value ? value : syncedRecord;
}

function patchPatientAcrossConvexQueries(
  queryClient: QueryClient,
  patch: PatientCachePatch,
  rollbacks?: OptimisticCacheRollback[]
): void {
  for (const query of queryClient
    .getQueryCache()
    .findAll({ predicate: (entry) => isConvexQueryKey(entry.queryKey) })) {
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      query.queryKey,
      (previous) => syncPatientInCachedValue(previous, patch),
      rollbacks
    );
  }
}

function applyPatientPatchAcrossConvexQueries(
  queryClient: QueryClient,
  patch: PatientCachePatch
): OptimisticCacheRollback[] {
  const rollbacks: OptimisticCacheRollback[] = [];
  patchPatientAcrossConvexQueries(queryClient, patch, rollbacks);

  return rollbacks;
}

function toPatientProfilePatch(patient: PatientResponse): PatientCachePatch {
  const patch: PatientCachePatch = { id: patient.id };
  const mutablePatch = patch as Record<PatientProfileKey, unknown>;
  for (const key of PATIENT_PROFILE_KEYS) mutablePatch[key] = patient[key];

  return patch;
}

export function isOptimisticPatientId(id: string | null | undefined): boolean {
  return isOptimisticId(id, OPTIMISTIC_PATIENT_ID_PREFIX);
}

function calculateAge(dateOfBirth: string | null, now: Date): number | null {
  if (!dateOfBirth) return null;
  const birthDate = new Date(dateOfBirth);
  if (Number.isNaN(birthDate.getTime())) return null;
  let age = now.getFullYear() - birthDate.getFullYear();
  const monthDelta = now.getMonth() - birthDate.getMonth();
  if (
    monthDelta < 0 ||
    (monthDelta === 0 && now.getDate() < birthDate.getDate())
  )
    age -= 1;

  return age >= 0 ? age : null;
}

function buildOptimisticPatient(body: CreatePatientRequest): PatientResponse {
  const now = new Date();
  const nowIso = now.toISOString();
  const dateOfBirth = body.dateOfBirth ?? null;
  const toCreateText = (value: string | null | undefined) =>
    normalizeOptionalText(value) ?? null;

  return {
    id: createOptimisticId(
      OPTIMISTIC_PATIENT_ID_PREFIX
    ) as PatientResponse['id'],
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
  if (!needle) return true;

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
  return (
    isFirstPageArgs(args) &&
    !args.filter &&
    args.activityFilter !== 'recently_visited' &&
    args.activityFilter !== 'idle' &&
    (!args.gender || args.gender === patient.gender) &&
    (!args.familyId || args.familyId === patient.familyId) &&
    (!args.primaryDentistId ||
      args.primaryDentistId === patient.primaryDentistId) &&
    matchesPatientSearch(patient, args.search)
  );
}

function sortPatientListData(
  data: PatientResponse[],
  args: GetPatientsQueryParams
): PatientResponse[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder = args.sortOrder ?? 'desc';
  const getValue =
    PATIENT_SORT_GETTERS[sortBy] ?? PATIENT_SORT_GETTERS.createdAt;

  return [...data].sort((left, right) => {
    const leftValue = getValue(left);
    const rightValue = getValue(right);
    const comparison =
      typeof leftValue === 'number' && typeof rightValue === 'number'
        ? leftValue - rightValue
        : String(leftValue).localeCompare(String(rightValue));

    return sortOrder === 'asc' ? comparison : -comparison;
  });
}

function upsertPaginatedCache<T extends { id: string }>(
  previous: PaginatedPatientCache<T> | undefined,
  item: T,
  args: { limit?: unknown },
  include: boolean,
  sortItems: (data: T[]) => T[]
): PaginatedPatientCache<T> | undefined {
  if (!previous || !include) return previous;
  const existingIndex = previous.data.findIndex(
    (entry) => entry.id === item.id
  );
  const mergedData =
    existingIndex === -1
      ? [item, ...previous.data]
      : previous.data.map((entry) => (entry.id === item.id ? item : entry));

  return {
    ...previous,
    data: sortItems(mergedData).slice(
      0,
      getListLimit(args, previous.meta, mergedData.length)
    ),
    meta: updatePaginatedMetaTotal(
      previous.meta,
      existingIndex === -1 ? 1 : 0
    ) as PaginatedPatientCache<T>['meta']
  };
}

function upsertOptimisticPatientInList(
  previous: PatientListResponse | undefined,
  patient: PatientResponse,
  args: GetPatientsQueryParams
): PatientListResponse | undefined {
  return upsertPaginatedCache(
    previous,
    patient,
    args,
    matchesPatientListArgs(patient, args),
    (data) => sortPatientListData(data, args)
  );
}

function upsertOptimisticPatientInSummary(
  previous: PatientSummaryListResponse | undefined,
  patient: PatientResponse,
  args: GetPatientsSummaryQueryParams
): PatientSummaryListResponse | undefined {
  return upsertPaginatedCache(
    previous,
    toPatientSummaryItem(patient),
    args,
    isFirstPageArgs(args) && matchesPatientSearch(patient, args.search),
    (data) =>
      [...data].sort((left, right) =>
        left.fullName.localeCompare(right.fullName)
      )
  );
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
      if (!args) return previous;

      return queryName === PATIENT_LIST_QUERY_NAME
        ? upsertOptimisticPatientInList(
            previous as PatientListResponse | undefined,
            patient,
            args as GetPatientsQueryParams
          )
        : upsertOptimisticPatientInSummary(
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
  return (
    isConvexQueryKeyForFunctionName(queryKey, PATIENT_ALLERGIES_QUERY_NAME) &&
    String(getConvexQueryArgs(queryKey)?.patientId ?? '') === patientId
  );
}

function isListData<T>(value: unknown): value is { data: T[] } {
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
  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) =>
      isConvexQueryKeyForFunctionName(entry.queryKey, ALLERGY_LIST_QUERY_NAME)
  })) {
    const value = query.state.data;
    if (!isListData<unknown>(value)) continue;
    for (const item of value.data) {
      if (isAllergyListItem(item)) allergiesById.set(item.id, item);
    }
  }

  return allergiesById;
}

function getExistingPatientAllergiesByAllergyId(
  queryClient: QueryClient,
  patientId: string
): Map<string, PatientAllergyItem> {
  const existingByAllergyId = new Map<string, PatientAllergyItem>();
  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) =>
      isPatientAllergiesQueryForPatient(entry.queryKey, patientId)
  })) {
    const value = query.state.data;
    if (!isListData<PatientAllergyItem>(value)) continue;
    for (const item of value.data)
      existingByAllergyId.set(String(item.allergyId), item);
  }

  return existingByAllergyId;
}

function sortPatientAllergies(
  allergies: PatientAllergyItem[]
): PatientAllergyItem[] {
  return [...allergies].sort((left, right) =>
    left.dangerLevel !== right.dangerLevel
      ? left.dangerLevel === 'danger'
        ? -1
        : 1
      : left.name.localeCompare(right.name, undefined, { sensitivity: 'base' })
  );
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
    if (seen.has(allergyId)) continue;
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

  return rollbacks.length === 0
    ? null
    : createOptimisticCacheRollback(queryClient, rollbacks);
}

function syncPatientAllergyQueries(
  queryClient: QueryClient,
  patientId: string,
  allergies: PatientAllergyItem[],
  rollbacks?: OptimisticCacheRollback[]
): void {
  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) =>
      isPatientAllergiesQueryForPatient(entry.queryKey, patientId)
  })) {
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      query.queryKey,
      (previous) =>
        isListData<PatientAllergyItem>(previous)
          ? { ...previous, data: allergies }
          : previous,
      rollbacks
    );
  }
}

function removePatientAllergyFromList(
  previous: { data: PatientAllergyItem[] } | undefined,
  allergyId: string
): { data: PatientAllergyItem[] } | undefined {
  if (!isListData<PatientAllergyItem>(previous)) return previous;
  const data = previous.data.filter(
    (allergy) => String(allergy.allergyId) !== allergyId
  );

  return data.length === previous.data.length
    ? previous
    : { ...previous, data };
}

export function removeAllergyFromPatientsCache(
  queryClient: QueryClient,
  allergyId: string,
  rollbacks?: OptimisticCacheRollback[]
): void {
  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) =>
      isConvexQueryKeyForFunctionName(
        entry.queryKey,
        PATIENT_ALLERGIES_QUERY_NAME
      )
  })) {
    const previous = query.state.data;
    const next = removePatientAllergyFromList(
      previous as { data: PatientAllergyItem[] } | undefined,
      allergyId
    );
    if (!next || next === previous) continue;
    setQueryDataWithOptionalOptimisticRollback<{ data: PatientAllergyItem[] }>(
      queryClient,
      query.queryKey,
      (current) => removePatientAllergyFromList(current, allergyId),
      rollbacks
    );
    const patientId = getConvexQueryArgs(query.queryKey)?.patientId;
    if (typeof patientId !== 'string') continue;
    const patch = toPatientAllergyProfilePatch(
      patientId,
      sortPatientAllergies(next.data)
    );
    if (rollbacks)
      rollbacks.push(
        ...applyPatientPatchAcrossConvexQueries(queryClient, patch)
      );
    else patchPatientAcrossConvexQueries(queryClient, patch);
  }
}

function toOptimisticPatientPatch(
  patientId: string,
  body: UpdatePatientRequest
): PatientCachePatch | null {
  const patch: PatientCachePatch = { id: patientId };
  if (body.fullName !== undefined) patch.fullName = body.fullName.trim();
  for (const key of UPDATE_OPTIONAL_TEXT_KEYS) {
    if (body[key] !== undefined) patch[key] = normalizeOptionalText(body[key]);
  }
  if (body.dateOfBirth !== undefined) patch.dateOfBirth = body.dateOfBirth;
  if (body.gender !== undefined) patch.gender = body.gender;
  if (body.isChild !== undefined) patch.isChild = body.isChild;
  if (body.notes !== undefined)
    patch.notes = body.notes === null ? null : body.notes;
  if (body.primaryDentistId !== undefined)
    patch.primaryDentistId = body.primaryDentistId;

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

function combineOptionalRollbacks(
  ...rollbacks: Array<(() => void) | null>
): (() => void) | null {
  const active = rollbacks.filter(
    (rollback): rollback is () => void => !!rollback
  );
  if (!active.length) return null;

  return () => {
    for (let index = active.length - 1; index >= 0; index -= 1) active[index]();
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

  const dashboardImpact = buildDashboardPatientCreateImpact(queryClient, {
    id: optimisticPatient.id,
    fullName: optimisticPatient.fullName,
    customId: optimisticPatient.customId,
    phone: optimisticPatient.phone,
    gender: optimisticPatient.gender,
    lastVisitAt: null,
    createdAt: Date.parse(optimisticPatient.createdAt)
  });
  const statSnapshot = dashboardImpact
    ? applyStatImpacts(queryClient, [dashboardImpact])
    : null;
  const baseSnapshot = createOptimisticMutationSnapshot(
    queryClient,
    rollbacks,
    {
      optimisticPatient
    }
  );

  return {
    optimisticPatient: baseSnapshot.optimisticPatient,
    rollback: statSnapshot
      ? mergeStatSnapshotIntoRollback(baseSnapshot.rollback, statSnapshot)
      : baseSnapshot.rollback
  };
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
  patchPatientAcrossConvexQueries(queryClient, toPatientProfilePatch(patient));
}

export function applyOptimisticPatientUpdate(
  queryClient: QueryClient,
  patientId: string,
  body: UpdatePatientRequest
): (() => void) | null {
  const patch = toOptimisticPatientPatch(patientId, body);

  return combineOptionalRollbacks(
    body.familyId !== undefined
      ? applyOptimisticPatientFamilyChange(
          queryClient,
          patientId,
          body.familyId
        )
      : null,
    patch ? applyPatientCachePatch(queryClient, patch) : null
  );
}

export function applyOptimisticPatientBalanceAdjustment(
  queryClient: QueryClient,
  patientId: string,
  delta: number
): (() => void) | null {
  if (!Number.isFinite(delta) || delta === 0) return null;
  const patient = queryClient.getQueryData<PatientResponse>(
    patientQueries.detail(patientId).queryKey
  );
  if (!patient) return null;
  const nextBalance = patient.balance + delta;

  return applyPatientCachePatch(queryClient, {
    id: patientId,
    balance: nextBalance,
    availableBalance: Math.max(nextBalance, 0),
    updatedAt: new Date().toISOString()
  });
}

export function applyOptimisticPatientBalanceRefund(
  queryClient: QueryClient,
  patientId: string,
  amount: number
): (() => void) | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;

  return applyOptimisticPatientBalanceAdjustment(
    queryClient,
    patientId,
    -amount
  );
}

export function applyOptimisticPatientFamilyUpdate(
  queryClient: QueryClient,
  patientId: string,
  family: PatientFamilySummary | null,
  options?: { syncFamily?: boolean }
): (() => void) | null {
  return combineOptionalRollbacks(
    options?.syncFamily === false
      ? null
      : applyOptimisticPatientFamilyChange(
          queryClient,
          patientId,
          family?.id ?? null
        ),
    applyPatientCachePatch(queryClient, {
      id: patientId,
      familyId: family?.id ?? null,
      family
    })
  );
}

export function syncPatientAllergiesToCache(
  queryClient: QueryClient,
  patientId: string,
  allergies: PatientAllergyItem[]
): void {
  const sortedAllergies = sortPatientAllergies(allergies);
  syncPatientAllergyQueries(queryClient, patientId, sortedAllergies);
  patchPatientAcrossConvexQueries(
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

  return rollbacks.length === 0
    ? null
    : createOptimisticCacheRollback(queryClient, rollbacks);
}
