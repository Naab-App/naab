import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticId,
  createOptionalOptimisticCacheRollback,
  invalidateConvexQueriesForFunctionNames,
  isConvexQueryKeyForFunctionName,
  setQueryDataWithOptionalOptimisticRollback,
  updateMatchingConvexQueryData,
  updatePaginatedMetaTotal
} from '@/lib/convex/cache-updates';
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

function createRollback(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[]
): OptimisticDentistSnapshot {
  return {
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

function createOptimisticDentistId(): DentistResponse['id'] {
  return createOptimisticId(
    OPTIMISTIC_DENTIST_ID_PREFIX
  ) as DentistResponse['id'];
}

function getStringArg(args: DentistQueryArgs, key: string): string | undefined {
  const value = args?.[key];

  return typeof value === 'string' ? value : undefined;
}

function getNumberArg(args: DentistQueryArgs, key: string): number | undefined {
  const value = args?.[key];

  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function isFirstPage(args: DentistQueryArgs): boolean {
  return (getNumberArg(args, 'page') ?? 1) <= 1;
}

function getLimit(args: DentistQueryArgs, fallback: number): number {
  return Math.max(1, getNumberArg(args, 'limit') ?? fallback);
}

function getDentistSearchValues(
  dentist: Pick<DentistResponse, 'licenseNumber' | 'specialization' | 'user'>
) {
  return [
    dentist.user.name,
    dentist.user.email,
    dentist.specialization ?? '',
    dentist.licenseNumber ?? ''
  ];
}

function matchesSearch(
  dentist: Pick<DentistResponse, 'licenseNumber' | 'specialization' | 'user'>,
  search: string | undefined
): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return getDentistSearchValues(dentist).some((value) =>
    value.toLowerCase().includes(needle)
  );
}

function matchesDentistListArgs(
  dentist: DentistListItem,
  args: DentistQueryArgs
): boolean {
  if (!matchesSearch(dentist, getStringArg(args, 'search'))) {
    return false;
  }

  const specialization = getStringArg(args, 'specialization')
    ?.trim()
    .toLowerCase();
  if (
    specialization &&
    (dentist.specialization ?? '').trim().toLowerCase() !== specialization
  ) {
    return false;
  }

  const hasCommission = getStringArg(args, 'hasCommission');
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
  const needle = getStringArg(args, 'search')?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return [dentist.user.name, dentist.specialization ?? ''].some((value) =>
    value.toLowerCase().includes(needle)
  );
}

function compareStrings(left: string, right: string, order: 'asc' | 'desc') {
  const result = left.localeCompare(right, undefined, { sensitivity: 'base' });

  return order === 'asc' ? result : -result;
}

function compareNumbers(left: number, right: number, order: 'asc' | 'desc') {
  const result = left - right;

  return order === 'asc' ? result : -result;
}

function compareDentistListItems(
  left: DentistListItem,
  right: DentistListItem,
  args: DentistQueryArgs
) {
  const order = getStringArg(args, 'sortOrder') === 'asc' ? 'asc' : 'desc';

  switch (getStringArg(args, 'sortBy')) {
    case 'commissionRate':
      return compareNumbers(left.commissionRate, right.commissionRate, order);
    case 'phone':
      return compareStrings(left.phone ?? '', right.phone ?? '', order);
    case 'name':
      return compareStrings(left.user.name, right.user.name, order);
    case 'createdAt':
    default:
      return compareStrings(left.createdAt, right.createdAt, order);
  }
}

function compareDentistSummaryItems(
  left: DentistSummaryListItem,
  right: DentistSummaryListItem
) {
  return left.user.name.localeCompare(right.user.name, undefined, {
    sensitivity: 'base'
  });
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

function trimToQueryLimit<TItem>(
  items: TItem[],
  args: DentistQueryArgs,
  fallback: number
) {
  return items.slice(0, getLimit(args, fallback));
}

function patchDentistRecord<T extends Record<string, unknown>>(
  dentist: T,
  body: UpdateDentistRequest
): T {
  const next: Record<string, unknown> = { ...dentist };

  if (body.licenseNumber !== undefined && 'licenseNumber' in next) {
    next.licenseNumber = body.licenseNumber;
  }
  if (body.specialization !== undefined && 'specialization' in next) {
    next.specialization = body.specialization;
  }
  if (body.phone !== undefined && 'phone' in next) {
    next.phone = body.phone;
  }
  if (body.bio !== undefined && 'bio' in next) {
    next.bio = body.bio;
  }
  if (body.commissionRate !== undefined && 'commissionRate' in next) {
    next.commissionRate = body.commissionRate;
  }
  if (body.color !== undefined && 'color' in next) {
    next.color = body.color;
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

  for (const key of [
    'licenseNumber',
    'specialization',
    'phone',
    'bio',
    'commissionRate',
    'color',
    'isArchived',
    'updatedAt'
  ]) {
    if (key in next) {
      next[key] = response[key as keyof UpdateDentistResponse];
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

  const listQueries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, DENTIST_LIST_QUERY_NAME)
  });

  for (const query of listQueries) {
    const list = queryClient.getQueryData<DentistListResponse>(query.queryKey);
    const dentist = list?.data.find((item) => item.id === dentistId);
    if (dentist) {
      return dentist as DentistResponse;
    }
  }

  return null;
}

function getCachedStaffRow(
  queryClient: QueryClient,
  predicate: (row: StaffMemberRow) => boolean
): StaffMemberRow | null {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, STAFF_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const rows = queryClient.getQueryData<StaffListResponse>(query.queryKey);
    const row = rows?.find(predicate);
    if (row) {
      return row;
    }
  }

  return null;
}

function getCachedStaffRowForDentist(
  queryClient: QueryClient,
  dentistId: string
): StaffMemberRow | null {
  return getCachedStaffRow(queryClient, (row) => row.dentistId === dentistId);
}

function getCachedStaffRowForMember(
  queryClient: QueryClient,
  memberId: string
): StaffMemberRow | null {
  return getCachedStaffRow(queryClient, (row) => row.memberId === memberId);
}

function getCachedEligibleMember(
  queryClient: QueryClient,
  memberId: string
): EligibleMember | null {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        ELIGIBLE_MEMBERS_QUERY_NAME
      )
  });

  for (const query of queries) {
    const rows = queryClient.getQueryData<EligibleMembersResponse>(
      query.queryKey
    );
    const row = rows?.find((member) => member.memberId === memberId);
    if (row) {
      return row;
    }
  }

  return null;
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
  updateMatchingConvexQueryData<DentistListResponse>(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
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

  updateMatchingConvexQueryData<DentistSummaryListResponse>(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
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

function addDentistToLists(
  queryClient: QueryClient,
  dentist: DentistResponse,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<DentistListResponse>(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
    (previous, args) => {
      if (!previous) {
        return previous;
      }

      const alreadyExists = previous.data.some(
        (item) => item.id === dentist.id
      );
      const mustInclude = getStringArg(args, 'mustInclude') === dentist.id;
      if (
        !alreadyExists &&
        !mustInclude &&
        (!isFirstPage(args) || !matchesDentistListArgs(dentist, args))
      ) {
        return previous;
      }

      const data = trimToQueryLimit(
        upsertListItem(previous.data, dentist).sort((left, right) =>
          compareDentistListItems(left, right, args)
        ),
        args,
        previous.data.length + 1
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

  const summary = toDentistSummaryItem(dentist);
  updateMatchingConvexQueryData<DentistSummaryListResponse>(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
    (previous, args) => {
      if (!previous) {
        return previous;
      }

      const alreadyExists = previous.data.some(
        (item) => item.id === dentist.id
      );
      const mustInclude = getStringArg(args, 'mustInclude') === dentist.id;
      if (
        !alreadyExists &&
        !mustInclude &&
        (!isFirstPage(args) || !matchesDentistSummaryArgs(summary, args))
      ) {
        return previous;
      }

      const data = trimToQueryLimit(
        upsertListItem(previous.data, summary).sort(compareDentistSummaryItems),
        args,
        previous.data.length + 1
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
  updateMatchingConvexQueryData<DentistListResponse>(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
    (previous) => {
      if (!previous?.data.some((item) => item.id === dentistId)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.map((item) =>
          item.id === dentistId ? patchDentistRecord(item, body) : item
        )
      };
    },
    rollbacks
  );

  updateMatchingConvexQueryData<DentistSummaryListResponse>(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
    (previous) => {
      if (!previous?.data.some((item) => item.id === dentistId)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.map((item) =>
          item.id === dentistId ? patchDentistRecord(item, body) : item
        )
      };
    },
    rollbacks
  );
}

function syncDentistListsWithResponse(
  queryClient: QueryClient,
  response: UpdateDentistResponse,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<DentistListResponse>(
    queryClient,
    DENTIST_LIST_QUERY_NAME,
    (previous) => {
      if (!previous?.data.some((item) => item.id === response.id)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.map((item) =>
          item.id === response.id ? { ...item, ...response } : item
        )
      };
    },
    rollbacks
  );

  updateMatchingConvexQueryData<DentistSummaryListResponse>(
    queryClient,
    DENTIST_SUMMARY_QUERY_NAME,
    (previous) => {
      if (!previous?.data.some((item) => item.id === response.id)) {
        return previous;
      }

      return {
        ...previous,
        data: previous.data.map((item) =>
          item.id === response.id
            ? patchDentistWithResponse(item, response)
            : item
        )
      };
    },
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

function getUserEmailFromRecord(user: Record<string, unknown> | null) {
  return typeof user?.email === 'string' ? user.email.trim() : '';
}

function getUserImageFromRecord(user: Record<string, unknown> | null) {
  return typeof user?.image === 'string' ? user.image : null;
}

function normalizeOptionalString(value: string | null | undefined) {
  const trimmed = value?.trim() ?? '';

  return trimmed.length > 0 ? trimmed : null;
}

function buildEligibleMemberFromDentist(
  dentist: DentistResponse,
  staffRow: StaffMemberRow | null
): EligibleMember {
  return {
    memberId: dentist.memberId,
    userId: dentist.userId,
    role: staffRow?.role ?? 'member',
    user: {
      id: dentist.user.id,
      name: dentist.user.name,
      email: dentist.user.email,
      image: dentist.user.image
    }
  };
}

function removeEligibleMember(
  queryClient: QueryClient,
  memberId: string,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<EligibleMembersResponse>(
    queryClient,
    ELIGIBLE_MEMBERS_QUERY_NAME,
    (previous) => {
      if (!previous?.some((member) => member.memberId === memberId)) {
        return previous;
      }

      return previous.filter((member) => member.memberId !== memberId);
    },
    rollbacks
  );
}

function addEligibleMember(
  queryClient: QueryClient,
  member: EligibleMember,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<EligibleMembersResponse>(
    queryClient,
    ELIGIBLE_MEMBERS_QUERY_NAME,
    (previous) => {
      if (
        !previous ||
        previous.some((row) => row.memberId === member.memberId)
      ) {
        return previous;
      }

      return [...previous, member];
    },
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
    (previous) => {
      if (!previous?.some((row) => row.dentistId === dentist.id)) {
        return previous;
      }

      return previous.map((row) =>
        row.dentistId === dentist.id
          ? {
              ...row,
              color: dentist.color ?? row.color,
              commissionRate: dentist.commissionRate ?? row.commissionRate
            }
          : row
      );
    },
    rollbacks
  );

  updateMatchingConvexQueryData<StaffContextResponse>(
    queryClient,
    STAFF_CONTEXT_QUERY_NAME,
    (previous, args) => {
      if (!args || !previous || previous.dentistId !== dentist.id) {
        return previous;
      }

      return {
        ...previous,
        dentistColor: dentist.color ?? previous.dentistColor,
        commissionRate: dentist.commissionRate ?? previous.commissionRate
      };
    },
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

function getStaffRoleArg(args: DentistQueryArgs) {
  const role = getStringArg(args, 'role');

  return role === 'owner' ||
    role === 'admin' ||
    role === 'dentist' ||
    role === 'receptionist' ||
    role === 'member'
    ? role
    : null;
}

function staffRowMatchesRoleFilter(
  row: Pick<StaffMemberRow, 'role' | 'dentistId'>,
  args: DentistQueryArgs
) {
  const role = getStaffRoleArg(args);
  if (!role) {
    return true;
  }

  if (role === 'dentist') {
    return row.role === 'dentist' || row.dentistId !== null;
  }

  return row.role === role;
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
    (previous, args) => {
      if (
        !previous?.some(
          (row: StaffMemberRow) => row.memberId === dentist.memberId
        )
      ) {
        return previous;
      }

      return previous.flatMap((row: StaffMemberRow) => {
        if (row.memberId !== dentist.memberId) {
          return [row];
        }

        const updated = patchStaffRowWithDentist(row, dentist, options);

        return staffRowMatchesRoleFilter(updated, args) ? [updated] : [];
      });
    },
    rollbacks
  );
}

function clearStaffDentistProfile(
  queryClient: QueryClient,
  dentistId: string,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateMatchingConvexQueryData<StaffListResponse>(
    queryClient,
    STAFF_LIST_QUERY_NAME,
    (previous, args) => {
      if (
        !previous?.some((row: StaffMemberRow) => row.dentistId === dentistId)
      ) {
        return previous;
      }

      return previous.flatMap((row: StaffMemberRow) => {
        if (row.dentistId !== dentistId) {
          return [row];
        }

        const updated = {
          ...row,
          dentistId: null,
          color: null,
          commissionRate: null
        };

        return staffRowMatchesRoleFilter(updated, args) ? [updated] : [];
      });
    },
    rollbacks
  );

  updateMatchingConvexQueryData<StaffContextResponse>(
    queryClient,
    STAFF_CONTEXT_QUERY_NAME,
    (previous) => {
      if (!previous || previous.dentistId !== dentistId) {
        return previous;
      }

      return {
        ...previous,
        dentistId: null,
        dentistColor: null,
        commissionRate: null
      };
    },
    rollbacks
  );
}

function buildOptimisticDentistFromMember(
  queryClient: QueryClient,
  body: PromoteMemberRequest | OptimisticDentistCreateRequest
): DentistResponse | null {
  const staffRow = getCachedStaffRowForMember(queryClient, body.memberId);
  const eligibleMember = getCachedEligibleMember(queryClient, body.memberId);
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
    id: createOptimisticDentistId(),
    memberId: body.memberId as DentistResponse['memberId'],
    userId: userId as DentistResponse['userId'],
    licenseNumber:
      'licenseNumber' in body
        ? normalizeOptionalString(body.licenseNumber)
        : null,
    specialization:
      'specialization' in body
        ? normalizeOptionalString(body.specialization)
        : null,
    phone: null,
    bio: null,
    commissionRate: DEFAULT_DENTIST_COMMISSION_RATE,
    color: DEFAULT_DENTIST_COLOR,
    isArchived: false,
    organizationId: '' as DentistResponse['organizationId'],
    user: {
      id: userId as DentistResponse['user']['id'],
      name: getUserNameFromRecord(userRecord),
      email: getUserEmailFromRecord(userRecord),
      image: getUserImageFromRecord(userRecord)
    },
    createdAt: now,
    updatedAt: now
  };
}

function syncDentistCreate(
  queryClient: QueryClient,
  dentist: DentistResponse,
  rollbacks?: OptimisticCacheRollback[]
) {
  setQueryDataWithOptionalOptimisticRollback<DentistResponse>(
    queryClient,
    dentistQueries.detail(dentist.id).queryKey,
    () => dentist,
    rollbacks
  );
  addDentistToLists(queryClient, dentist, rollbacks);
  syncStaffDentistProfile(queryClient, dentist, rollbacks);
  removeEligibleMember(queryClient, dentist.memberId, rollbacks);
}

function syncDentistPromote(
  queryClient: QueryClient,
  dentist: DentistResponse,
  rollbacks?: OptimisticCacheRollback[]
) {
  setQueryDataWithOptionalOptimisticRollback<DentistResponse>(
    queryClient,
    dentistQueries.detail(dentist.id).queryKey,
    () => dentist,
    rollbacks
  );
  addDentistToLists(queryClient, dentist, rollbacks);
  syncStaffDentistProfile(queryClient, dentist, rollbacks, {
    promoteMemberRole: true
  });
  removeEligibleMember(queryClient, dentist.memberId, rollbacks);
}

function syncDentistRemove(
  queryClient: QueryClient,
  dentistId: string,
  rollbacks?: OptimisticCacheRollback[]
) {
  const cachedDentist = getCachedDentist(queryClient, dentistId);
  const staffRow = getCachedStaffRowForDentist(queryClient, dentistId);

  removeDentistDetail(queryClient, dentistId, rollbacks);
  removeDentistFromLists(queryClient, dentistId, rollbacks);
  clearStaffDentistProfile(queryClient, dentistId, rollbacks);

  if (cachedDentist) {
    addEligibleMember(
      queryClient,
      buildEligibleMemberFromDentist(cachedDentist, staffRow),
      rollbacks
    );
  }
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
    const optimisticDentist = patchDentistRecord(cachedDentist, body);
    setQueryDataWithOptionalOptimisticRollback<DentistResponse>(
      queryClient,
      dentistQueries.detail(dentistId).queryKey,
      () => optimisticDentist,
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

  return createRollback(queryClient, rollbacks);
}

export function applyOptimisticDentistCreate(
  queryClient: QueryClient,
  body: CreateDentistRequest
): OptimisticPromoteDentistSnapshot {
  const optimisticDentist = buildOptimisticDentistFromMember(queryClient, body);

  if (!optimisticDentist) {
    return {
      optimisticDentistId: null,
      rollback: () => undefined
    };
  }

  const rollbacks: OptimisticCacheRollback[] = [];
  syncDentistCreate(queryClient, optimisticDentist, rollbacks);

  return {
    optimisticDentistId: optimisticDentist.id,
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

export function syncDentistCreateToCache(
  queryClient: QueryClient,
  response: CreateDentistResponse
) {
  syncDentistCreate(queryClient, response);
}

export function replaceOptimisticDentistCreate(
  queryClient: QueryClient,
  snapshot: OptimisticPromoteDentistSnapshot,
  response: CreateDentistResponse
) {
  if (snapshot.optimisticDentistId) {
    replaceDentistInLists(queryClient, snapshot.optimisticDentistId, response);
  }

  syncDentistCreateToCache(queryClient, response);
}

export function applyOptimisticDentistRemove(
  queryClient: QueryClient,
  dentistId: string
): OptimisticDentistSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];

  syncDentistRemove(queryClient, dentistId, rollbacks);

  return createRollback(queryClient, rollbacks);
}

export function syncDentistRemoveToCache(
  queryClient: QueryClient,
  dentistId: string
) {
  syncDentistRemove(queryClient, dentistId);
}

export function applyOptimisticDentistPromote(
  queryClient: QueryClient,
  body: PromoteMemberRequest
): OptimisticPromoteDentistSnapshot {
  const optimisticDentist = buildOptimisticDentistFromMember(queryClient, body);

  if (!optimisticDentist) {
    return {
      optimisticDentistId: null,
      rollback: () => undefined
    };
  }

  const rollbacks: OptimisticCacheRollback[] = [];
  syncDentistPromote(queryClient, optimisticDentist, rollbacks);

  return {
    optimisticDentistId: optimisticDentist.id,
    rollback: createOptionalOptimisticCacheRollback(queryClient, rollbacks)
  };
}

export function syncDentistPromoteToCache(
  queryClient: QueryClient,
  response: PromoteMemberResponse
) {
  syncDentistPromote(queryClient, response);
}

export function replaceOptimisticDentistPromote(
  queryClient: QueryClient,
  snapshot: OptimisticPromoteDentistSnapshot,
  response: PromoteMemberResponse
) {
  if (snapshot.optimisticDentistId) {
    replaceDentistInLists(queryClient, snapshot.optimisticDentistId, response);
  }

  syncDentistPromoteToCache(queryClient, response);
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
