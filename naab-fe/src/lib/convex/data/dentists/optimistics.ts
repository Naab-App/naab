import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  compareNumbersByOrder,
  compareOptionalStrings,
  createOptimisticId,
  createOptimisticMutationSnapshot,
  createOptionalOptimisticCacheRollback,
  getListLimit,
  invalidateConvexQueriesForFunctionNames,
  isConvexQueryKeyForFunctionName,
  isFirstPageArgs,
  setQueryDataWithOptionalOptimisticRollback,
  textIncludes,
  updateMatchingConvexQueryData,
  updatePaginatedMetaTotal
} from '@/lib/convex/optimistics';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import type {
  CreateDentistRequest,
  CreateDentistResponse,
  DentistListResponse,
  DentistResponse,
  DentistSummaryListResponse,
  EligibleMembersResponse,
  PromoteMemberRequest,
  PromoteMemberResponse,
  UpdateDentistRequest,
  UpdateDentistResponse
} from '@/lib/convex/data/dentists/types';
import type {
  StaffContextResponse,
  StaffListResponse,
  StaffMemberRow
} from '@/lib/convex/data/staff/types';
import type { QueryClient } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const OPTIMISTIC_DENTIST_ID_PREFIX = 'optimistic-dentist:';
const DEFAULT_DENTIST_COLOR = '#4f46e5';
const DEFAULT_DENTIST_COMMISSION_RATE = 0;
const DENTIST_LIST_QUERY_NAME = getFunctionName(convexApi.dentists.list);
const DENTIST_SUMMARY_QUERY_NAME = getFunctionName(convexApi.dentists.summary);
const ELIGIBLE_MEMBERS_QUERY_NAME = getFunctionName(
  convexApi.dentists.eligibleMembers
);
const STAFF_LIST_QUERY_NAME = getFunctionName(convexApi.clinicMembers.list);
const STAFF_CONTEXT_QUERY_NAME = getFunctionName(
  convexApi.clinicMembers.getContext
);
const DENTIST_DERIVED_QUERY_NAMES = new Set([
  getFunctionName(convexApi.clinicOverview.getDentistInformation),
  getFunctionName(convexApi.treasury.getSummary)
]);
const DENTIST_BODY_PATCH_KEYS = [
  'licenseNumber',
  'specialization',
  'phone',
  'bio',
  'commissionRate',
  'color'
] as const;
const DENTIST_RESPONSE_PATCH_KEYS = [
  ...DENTIST_BODY_PATCH_KEYS,
  'isArchived',
  'updatedAt'
] as const;
const STAFF_ROLES = new Set([
  'owner',
  'admin',
  'dentist',
  'receptionist',
  'member'
]);

interface OptimisticDentistSnapshot {
  rollback: () => void;
}

interface OptimisticPromoteDentistSnapshot extends OptimisticDentistSnapshot {
  optimisticDentistId: string | null;
}

interface DentistPatch {
  id: string;
  color?: string;
  commissionRate?: number;
}

interface StaffDentistProfileSyncOptions {
  promoteMemberRole?: boolean;
}

type DentistListItem = DentistListResponse['data'][number];
type DentistSummaryListItem = DentistSummaryListResponse['data'][number];
type EligibleMember = EligibleMembersResponse[number];
type DentistQueryArgs = Record<string, unknown> | null;
type OptimisticDentistCreateRequest = Pick<
  CreateDentistRequest,
  'memberId' | 'licenseNumber' | 'specialization'
>;
type PaginatedDentistList<T extends { id: string }> = { data: T[]; meta: DentistListResponse['meta'] };

const argStr = (args: DentistQueryArgs, key: string) =>
  typeof args?.[key] === 'string' ? (args[key] as string) : undefined;
const sortOrder = (args: DentistQueryArgs): 'asc' | 'desc' =>
  argStr(args, 'sortOrder') === 'asc' ? 'asc' : 'desc';

function findCachedRow<T>(
  queryClient: QueryClient,
  queryName: string,
  predicate: (row: T) => boolean
): T | null {
  for (const { queryKey } of queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, queryName)
  })) {
    const row = queryClient.getQueryData<T[]>(queryKey)?.find(predicate);
    if (row) {
      return row;
    }
  }

  return null;
}

function matchesSearch(
  dentist: Pick<DentistResponse, 'licenseNumber' | 'specialization' | 'user'>,
  search: string | undefined
): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  const { user, licenseNumber, specialization } = dentist;

  return [
    user.name,
    user.email,
    specialization ?? '',
    licenseNumber ?? ''
  ].some((value) => textIncludes(value, needle));
}

function matchesDentistListArgs(
  dentist: DentistListItem,
  args: DentistQueryArgs
): boolean {
  if (!matchesSearch(dentist, argStr(args, 'search'))) {
    return false;
  }

  const specialization = argStr(args, 'specialization')?.trim().toLowerCase();
  if (
    specialization &&
    (dentist.specialization ?? '').trim().toLowerCase() !== specialization
  ) {
    return false;
  }

  const hasCommission = argStr(args, 'hasCommission');
  if (hasCommission === 'true') {
    return dentist.commissionRate > 0;
  }
  if (hasCommission === 'false') {
    return dentist.commissionRate <= 0;
  }

  return true;
}

function matchesDentistSummaryArgs(
  dentist: DentistSummaryListItem,
  args: DentistQueryArgs
): boolean {
  const needle = argStr(args, 'search')?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return [dentist.user.name, dentist.specialization ?? ''].some((value) =>
    textIncludes(value, needle)
  );
}

function compareDentistListItems(
  left: DentistListItem,
  right: DentistListItem,
  args: DentistQueryArgs
) {
  const order = sortOrder(args);

  switch (argStr(args, 'sortBy')) {
    case 'commissionRate':
      return compareNumbersByOrder(
        left.commissionRate,
        right.commissionRate,
        order
      );
    case 'phone':
      return compareOptionalStrings(left.phone, right.phone, order);
    case 'name':
      return compareOptionalStrings(
        left.user.name,
        right.user.name,
        order
      );
    case 'createdAt':
    default:
      return compareOptionalStrings(left.createdAt, right.createdAt, order);
  }
}

function toDentistSummaryItem(
  dentist: DentistResponse
): DentistSummaryListItem {
  return {
    id: dentist.id,
    memberId: dentist.memberId,
    userId: dentist.userId,
    specialization: dentist.specialization,
    color: dentist.color,
    isArchived: dentist.isArchived,
    user: {
      id: dentist.user.id,
      name: dentist.user.name,
      image: dentist.user.image
    }
  };
}

function upsertListItem<TItem extends { id: string }>(
  items: TItem[],
  item: TItem
) {
  let didReplace = false;
  const next = items.map((existing) => {
    if (existing.id !== item.id) {
      return existing;
    }

    didReplace = true;

    return item;
  });

  return didReplace ? next : [item, ...next];
}

function patchDentistRecord<T extends Record<string, unknown>>(
  dentist: T,
  body: UpdateDentistRequest
): T {
  const next: Record<string, unknown> = { ...dentist };

  for (const key of DENTIST_BODY_PATCH_KEYS) {
    if (body[key] !== undefined && key in next) {
      next[key] = body[key];
    }
  }
  if ('updatedAt' in next) {
    next.updatedAt = new Date().toISOString();
  }

  return next as T;
}

function patchDentistWithResponse<T extends Record<string, unknown>>(
  dentist: T,
  response: UpdateDentistResponse
): T {
  const next: Record<string, unknown> = { ...dentist };

  for (const key of DENTIST_RESPONSE_PATCH_KEYS) {
    if (key in next) {
      next[key] = response[key];
    }
  }

  return next as T;
}

function getCachedDentist(
  queryClient: QueryClient,
  dentistId: string
): DentistResponse | null {
  const detail = queryClient.getQueryData<DentistResponse>(
    dentistQueries.detail(dentistId).queryKey
  );
  if (detail) {
    return detail;
  }

  return (
    findCachedRow(queryClient, DENTIST_LIST_QUERY_NAME, (item: DentistListItem) =>
      item.id === dentistId
    ) as DentistResponse | null
  );
}

function mapDentistInPaginatedQueries<T extends { id: string }>(
  queryClient: QueryClient,
  queryName: string,
  dentistId: string,
  mapItem: (item: T) => T,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<PaginatedDentistList<T>>(
    queryClient,
    queryName,
    (previous) => {
      if (!previous?.data.some((item) => item.id === dentistId)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.map((item) =>
          item.id === dentistId ? mapItem(item) : item
        )
      };
    },
    rollbacks
  );
}

function removeDentistFromPaginatedQuery<T extends { id: string }>(
  queryClient: QueryClient,
  queryName: string,
  dentistId: string,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<PaginatedDentistList<T>>(
    queryClient,
    queryName,
    (previous) => {
      if (!previous?.data.some((item) => item.id === dentistId)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.filter((item) => item.id !== dentistId),
        meta: updatePaginatedMetaTotal(previous.meta, -1)
      };
    },
    rollbacks
  );
}

function removeDentistDetail(
  queryClient: QueryClient,
  dentistId: string,
  rollbacks?: OptimisticCacheRollback[]
) {
  setQueryDataWithOptionalOptimisticRollback<DentistResponse | undefined>(
    queryClient,
    dentistQueries.detail(dentistId).queryKey,
    () => undefined,
    rollbacks
  );
}

function removeDentistFromLists(
  queryClient: QueryClient,
  dentistId: string,
  rollbacks?: OptimisticCacheRollback[]
) {
  removeDentistFromPaginatedQuery<DentistListItem>(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
    dentistId,
    rollbacks
  );
  removeDentistFromPaginatedQuery<DentistSummaryListItem>(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
    dentistId,
    rollbacks
  );
}

function addDentistToPaginatedQuery<TItem extends { id: string }>(
  queryClient: QueryClient,
  queryName: string,
  item: TItem,
  options: {
    matches: (item: TItem, args: DentistQueryArgs) => boolean;
    compare: (left: TItem, right: TItem, args: DentistQueryArgs) => number;
  },
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<PaginatedDentistList<TItem>>(
    queryClient,
    queryName,
    (previous, args) => {
      if (!previous) {
        return previous;
      }

      const alreadyExists = previous.data.some(
        (existing) => existing.id === item.id
      );
      const mustInclude = argStr(args, 'mustInclude') === item.id;
      if (
        !alreadyExists &&
        !mustInclude &&
        (!isFirstPageArgs(args ?? {}) ||
          !options.matches(item, args))
      ) {
        return previous;
      }

      const data = upsertListItem(previous.data, item)
        .sort((left, right) => options.compare(left, right, args))
        .slice(
          0,
          Math.max(
            1,
            getListLimit(args ?? {}, undefined, previous.data.length + 1)
          )
        );

      return {
        ...previous,
        data,
        meta: alreadyExists
          ? previous.meta
          : updatePaginatedMetaTotal(previous.meta, 1)
      };
    },
    rollbacks
  );
}

function addDentistToLists(
  queryClient: QueryClient,
  dentist: DentistResponse,
  rollbacks?: OptimisticCacheRollback[]
) {
  addDentistToPaginatedQuery(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
    dentist,
    {
      matches: matchesDentistListArgs,
      compare: compareDentistListItems
    },
    rollbacks
  );

  const summary = toDentistSummaryItem(dentist);
  addDentistToPaginatedQuery(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
    summary,
    {
      matches: matchesDentistSummaryArgs,
      compare: (left, right) =>
        compareOptionalStrings(left.user.name, right.user.name, 'asc')
    },
    rollbacks
  );
}

function replaceDentistInLists(
  queryClient: QueryClient,
  optimisticDentistId: string,
  dentist: DentistResponse
) {
  removeDentistFromLists(queryClient, optimisticDentistId);
  removeDentistDetail(queryClient, optimisticDentistId);
  addDentistToLists(queryClient, dentist);
}

function syncDentistListsWithBody(
  queryClient: QueryClient,
  dentistId: string,
  body: UpdateDentistRequest,
  rollbacks?: OptimisticCacheRollback[]
) {
  const mapItem = <T extends { id: string }>(item: T) =>
    patchDentistRecord(item, body);

  mapDentistInPaginatedQueries(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
    dentistId,
    mapItem,
    rollbacks
  );
  mapDentistInPaginatedQueries(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
    dentistId,
    mapItem,
    rollbacks
  );
}

function syncDentistListsWithResponse(
  queryClient: QueryClient,
  response: UpdateDentistResponse,
  rollbacks?: OptimisticCacheRollback[]
) {
  mapDentistInPaginatedQueries<DentistListItem>(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
    response.id,
    (item) => ({ ...item, ...response }),
    rollbacks
  );
  mapDentistInPaginatedQueries(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
    response.id,
    (item) => patchDentistWithResponse(item, response),
    rollbacks
  );
}

function getUserNameFromRecord(user: Record<string, unknown> | null) {
  const name = typeof user?.name === 'string' ? user.name.trim() : '';
  if (name) {
    return name;
  }

  const firstName =
    typeof user?.firstName === 'string' ? user.firstName.trim() : '';
  const lastName =
    typeof user?.lastName === 'string' ? user.lastName.trim() : '';
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
  if (fullName) {
    return fullName;
  }

  const email = typeof user?.email === 'string' ? user.email.trim() : '';

  return email || 'Member';
}

function removeEligibleMember(
  queryClient: QueryClient,
  memberId: string,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<EligibleMembersResponse>(
    queryClient,
    ELIGIBLE_MEMBERS_QUERY_NAME,
    (previous) =>
      previous?.some((member) => member.memberId === memberId)
        ? previous.filter((member) => member.memberId !== memberId)
        : previous,
    rollbacks
  );
}

function syncStaffDentistFields(
  queryClient: QueryClient,
  dentist: DentistPatch,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<
    Array<{
      dentistId: string | null;
      color: string | null;
      commissionRate: number | null;
    }>
  >(
    queryClient,
    STAFF_LIST_QUERY_NAME,
    (previous) =>
      previous?.some((row) => row.dentistId === dentist.id)
        ? previous.map((row) =>
            row.dentistId === dentist.id
              ? {
                  ...row,
                  color: dentist.color ?? row.color,
                  commissionRate:
                    dentist.commissionRate ?? row.commissionRate
                }
              : row
          )
        : previous,
    rollbacks
  );

  updateMatchingConvexQueryData<StaffContextResponse>(
    queryClient,
    STAFF_CONTEXT_QUERY_NAME,
    (previous, args) =>
      args && previous?.dentistId === dentist.id
        ? {
            ...previous,
            dentistColor: dentist.color ?? previous.dentistColor,
            commissionRate: dentist.commissionRate ?? previous.commissionRate
          }
        : previous,
    rollbacks
  );
}

function patchStaffRowWithDentist(
  row: StaffMemberRow,
  dentist: DentistResponse,
  options?: StaffDentistProfileSyncOptions
): StaffMemberRow {
  return {
    ...row,
    role:
      options?.promoteMemberRole === true && row.role === 'member'
        ? 'dentist'
        : row.role,
    dentistId: dentist.id as StaffMemberRow['dentistId'],
    color: dentist.color,
    commissionRate: dentist.commissionRate
  };
}

function staffRowMatchesRoleFilter(
  row: Pick<StaffMemberRow, 'role' | 'dentistId'>,
  args: DentistQueryArgs
) {
  const role = argStr(args, 'role');
  if (!role || !STAFF_ROLES.has(role)) {
    return true;
  }
  if (role === 'dentist') {
    return row.role === 'dentist' || row.dentistId !== null;
  }

  return row.role === role;
}

function mapStaffRowsForDentist(
  previous: StaffListResponse,
  args: DentistQueryArgs,
  match: (row: StaffMemberRow) => boolean,
  update: (row: StaffMemberRow) => StaffMemberRow
) {
  if (!previous.some(match)) {
    return previous;
  }

  return previous.flatMap((row) => {
    if (!match(row)) {
      return [row];
    }

    const updated = update(row);

    return staffRowMatchesRoleFilter(updated, args) ? [updated] : [];
  });
}

function syncStaffDentistProfile(
  queryClient: QueryClient,
  dentist: DentistResponse,
  rollbacks?: OptimisticCacheRollback[],
  options?: StaffDentistProfileSyncOptions
) {
  updateMatchingConvexQueryData<StaffListResponse>(
    queryClient,
    STAFF_LIST_QUERY_NAME,
    (previous, args) =>
      previous
        ? mapStaffRowsForDentist(
            previous,
            args,
            (row) => row.memberId === dentist.memberId,
            (row) => patchStaffRowWithDentist(row, dentist, options)
          )
        : previous,
    rollbacks
  );
}

function buildOptimisticDentistFromMember(
  queryClient: QueryClient,
  body: PromoteMemberRequest | OptimisticDentistCreateRequest
): DentistResponse | null {
  const staffRow = findCachedRow<StaffMemberRow>(
    queryClient,
    STAFF_LIST_QUERY_NAME,
    (row) => row.memberId === body.memberId
  );
  const eligibleMember = findCachedRow<EligibleMember>(
    queryClient,
    ELIGIBLE_MEMBERS_QUERY_NAME,
    (member) => member.memberId === body.memberId
  );
  const userRecord =
    (staffRow?.user as Record<string, unknown> | null | undefined) ??
    (eligibleMember?.user as Record<string, unknown> | null | undefined) ??
    null;
  const userId = staffRow?.userId ?? eligibleMember?.userId;

  if (!userId) {
    return null;
  }

  const now = new Date().toISOString();

  return {
    id: createOptimisticId(
      OPTIMISTIC_DENTIST_ID_PREFIX
    ) as DentistResponse['id'],
    memberId: body.memberId as DentistResponse['memberId'],
    userId: userId as DentistResponse['userId'],
    licenseNumber:
      'licenseNumber' in body ? getTrimmedName(body.licenseNumber) : null,
    specialization:
      'specialization' in body ? getTrimmedName(body.specialization) : null,
    phone: null,
    bio: null,
    commissionRate: DEFAULT_DENTIST_COMMISSION_RATE,
    color: DEFAULT_DENTIST_COLOR,
    isArchived: false,
    organizationId: '' as DentistResponse['organizationId'],
    user: {
      id: userId as DentistResponse['user']['id'],
      name: getUserNameFromRecord(userRecord),
      email:
        typeof userRecord?.email === 'string' ? userRecord.email.trim() : '',
      image:
        typeof userRecord?.image === 'string' ? userRecord.image : null
    },
    createdAt: now,
    updatedAt: now
  };
}

function syncDentistUpsert(
  queryClient: QueryClient,
  dentist: DentistResponse,
  rollbacks?: OptimisticCacheRollback[],
  options?: StaffDentistProfileSyncOptions
) {
  setQueryDataWithOptionalOptimisticRollback<DentistResponse>(
    queryClient,
    dentistQueries.detail(dentist.id).queryKey,
    () => dentist,
    rollbacks
  );
  addDentistToLists(queryClient, dentist, rollbacks);
  syncStaffDentistProfile(queryClient, dentist, rollbacks, options);
  removeEligibleMember(queryClient, dentist.memberId, rollbacks);
}

function applyOptimisticDentistUpsert(
  queryClient: QueryClient,
  body: PromoteMemberRequest | OptimisticDentistCreateRequest,
  options?: StaffDentistProfileSyncOptions
): OptimisticPromoteDentistSnapshot {
  const optimisticDentist = buildOptimisticDentistFromMember(
    queryClient,
    body
  );

  if (!optimisticDentist) {
    return {
      optimisticDentistId: null,
      rollback: () => undefined
    };
  }

  const rollbacks: OptimisticCacheRollback[] = [];
  syncDentistUpsert(queryClient, optimisticDentist, rollbacks, options);

  return {
    optimisticDentistId: optimisticDentist.id,
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

function replaceOptimisticDentistUpsert(
  queryClient: QueryClient,
  snapshot: OptimisticPromoteDentistSnapshot,
  response: DentistResponse,
  sync: (queryClient: QueryClient, dentist: DentistResponse) => void
) {
  if (snapshot.optimisticDentistId) {
    replaceDentistInLists(
      queryClient,
      snapshot.optimisticDentistId,
      response
    );
  }

  sync(queryClient, response);
}

export function refreshDentistDerivedQueriesInBackground(
  queryClient: QueryClient
) {
  void invalidateConvexQueriesForFunctionNames(
    queryClient,
    DENTIST_DERIVED_QUERY_NAMES
  );
}

export function applyOptimisticDentistUpdate(
  queryClient: QueryClient,
  dentistId: string,
  body: UpdateDentistRequest
): OptimisticDentistSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  const cachedDentist = getCachedDentist(queryClient, dentistId);

  if (cachedDentist) {
    setQueryDataWithOptionalOptimisticRollback<DentistResponse>(
      queryClient,
      dentistQueries.detail(dentistId).queryKey,
      () => patchDentistRecord(cachedDentist, body),
      rollbacks
    );
  }

  syncDentistListsWithBody(queryClient, dentistId, body, rollbacks);
  syncStaffDentistFields(
    queryClient,
    {
      id: dentistId,
      color: body.color,
      commissionRate: body.commissionRate
    },
    rollbacks
  );

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {});
}

export function applyOptimisticDentistCreate(
  queryClient: QueryClient,
  body: CreateDentistRequest
): OptimisticPromoteDentistSnapshot {
  return applyOptimisticDentistUpsert(queryClient, body);
}

export function syncDentistCreateToCache(
  queryClient: QueryClient,
  response: CreateDentistResponse
) {
  syncDentistUpsert(queryClient, response);
}

export function replaceOptimisticDentistCreate(
  queryClient: QueryClient,
  snapshot: OptimisticPromoteDentistSnapshot,
  response: CreateDentistResponse
) {
  replaceOptimisticDentistUpsert(
    queryClient,
    snapshot,
    response,
    syncDentistCreateToCache
  );
}

export function applyOptimisticDentistPromote(
  queryClient: QueryClient,
  body: PromoteMemberRequest
): OptimisticPromoteDentistSnapshot {
  return applyOptimisticDentistUpsert(queryClient, body, {
    promoteMemberRole: true
  });
}

export function syncDentistPromoteToCache(
  queryClient: QueryClient,
  response: PromoteMemberResponse
) {
  syncDentistUpsert(queryClient, response, undefined, {
    promoteMemberRole: true
  });
}

export function replaceOptimisticDentistPromote(
  queryClient: QueryClient,
  snapshot: OptimisticPromoteDentistSnapshot,
  response: PromoteMemberResponse
) {
  replaceOptimisticDentistUpsert(
    queryClient,
    snapshot,
    response,
    syncDentistPromoteToCache
  );
}

export function syncDentistUpdateToCache(
  queryClient: QueryClient,
  response: UpdateDentistResponse
) {
  queryClient.setQueryData(
    dentistQueries.detail(response.id).queryKey,
    response
  );
  syncDentistListsWithResponse(queryClient, response);
  syncStaffDentistFields(queryClient, {
    id: response.id,
    color: response.color,
    commissionRate: response.commissionRate
  });
}
