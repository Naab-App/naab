import { api as convexApi } from '@/lib/convex/api';
import { queries as staffQueries } from '@/lib/convex/data/staff/queries';
import type {
  InviteStaffMemberOptimisticRequest,
  InviteStaffMemberResponse,
  SetStaffMemberPermissionsRequest,
  SetStaffMemberPermissionsResponse,
  StaffGroupedPermissionsResponse,
  StaffListResponse,
  StaffMemberPermissionsResponse,
  StaffMemberRow,
  StaffSortBy,
  UpdateStaffRoleOptimisticRequest,
  UpdateStaffRoleResponse
} from '@/lib/convex/data/staff/types';
import {
  type OptimisticCacheRollback,
  compareNumbersByOrder,
  compareOptionalStrings,
  createOptimisticId,
  createOptionalOptimisticCacheRollback,
  getConvexQueryArgs,
  invalidateConvexQueriesForFunctionNames,
  setQueryDataWithOptionalOptimisticRollback,
  textIncludes,
  updateMatchingConvexQueryData
} from '@/lib/convex/optimistics';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';
import { getTrimmedName } from '@/utils/common/trimmed-string';

const OPTIMISTIC_STAFF_MEMBER_ID_PREFIX = 'optimistic-staff-member:';
const OPTIMISTIC_STAFF_USER_ID_PREFIX = 'optimistic-staff-user:';
const OPTIMISTIC_STAFF_PERMISSION_OVERRIDE_ID_PREFIX =
  'optimistic-staff-permission-override:';
const OPTIMISTIC_STAFF_PERMISSION_ID_PREFIX = 'optimistic-staff-permission:';
const STAFF_LIST_QUERY_NAME = getFunctionName(convexApi.clinicMembers.list);
const STAFF_CONVEX_QUERY_NAMES = new Set([
  STAFF_LIST_QUERY_NAME,
  getFunctionName(convexApi.clinicMembers.getContext),
  getFunctionName(convexApi.memberPermissions.getMember)
]);
const STAFF_ROLE_FILTERS = new Set([
  'owner',
  'admin',
  'dentist',
  'receptionist'
]);
const STAFF_SORT_BY = new Set<StaffSortBy>([
  'commissionRate',
  'createdAt',
  'email',
  'name',
  'role'
]);
type StaffRoleFilter =
  | 'owner'
  | 'admin'
  | 'dentist'
  | 'receptionist'
  | 'member';
type StaffSortOrder = 'asc' | 'desc';

interface OptimisticStaffSnapshot {
  rollback: () => void;
}

interface OptimisticStaffInviteSnapshot extends OptimisticStaffSnapshot {
  optimisticMemberId: string | null;
}

function getQueryArgString(queryKey: QueryKey, key: string): string | null {
  const args = getConvexQueryArgs(queryKey);

  return args ? getTrimmedName(args[key]) : null;
}

function normalizeStaffRole(value: unknown): StaffRoleFilter {
  const role = getTrimmedName(value)?.toLowerCase();

  return role && STAFF_ROLE_FILTERS.has(role)
    ? (role as StaffRoleFilter)
    : 'member';
}

function getStaffName(row: StaffMemberRow): string {
  const user = row.user;
  if (!user) return '';

  return (
    getTrimmedName(user.name) ??
    [user.firstName, user.lastName]
      .filter((value): value is string => typeof value === 'string')
      .join(' ')
      .trim()
  );
}

function getStaffEmail(row: StaffMemberRow): string {
  return row.user?.email?.trim() ?? '';
}

function getStaffCreatedAt(row: StaffMemberRow): number {
  return row.acceptedAt ?? row.invitedAt ?? row.joinedAt;
}

function getQueryRoleFilter(queryKey: QueryKey): StaffRoleFilter | null {
  const role = getQueryArgString(queryKey, 'role');

  return role ? normalizeStaffRole(role) : null;
}

function getQuerySortBy(queryKey: QueryKey): StaffSortBy {
  const sortBy = getQueryArgString(queryKey, 'sortBy');

  return sortBy && STAFF_SORT_BY.has(sortBy as StaffSortBy)
    ? (sortBy as StaffSortBy)
    : 'createdAt';
}

function getQuerySortOrder(queryKey: QueryKey): StaffSortOrder {
  return getQueryArgString(queryKey, 'sortOrder') === 'asc' ? 'asc' : 'desc';
}

function matchesRoleFilter(
  row: StaffMemberRow,
  role: StaffRoleFilter | null
): boolean {
  if (!role) return true;
  if (role === 'dentist') {
    return normalizeStaffRole(row.role) === 'dentist' || row.dentistId !== null;
  }

  return normalizeStaffRole(row.role) === role;
}

function matchesSearch(row: StaffMemberRow, search: string | null): boolean {
  if (!search) return true;
  const needle = search.toLowerCase();

  return [
    getStaffName(row),
    getStaffEmail(row),
    normalizeStaffRole(row.role)
  ].some((value) => textIncludes(value, needle));
}

function matchesListQuery(
  row: StaffMemberRow,
  queryKey: QueryKey,
  isNew: boolean
): boolean {
  if (isNew && getQueryArgString(queryKey, 'filter') !== null) return false;

  return (
    matchesRoleFilter(row, getQueryRoleFilter(queryKey)) &&
    matchesSearch(row, getQueryArgString(queryKey, 'search'))
  );
}

function compareStaffRows(
  left: StaffMemberRow,
  right: StaffMemberRow,
  sortBy: StaffSortBy,
  order: StaffSortOrder
): number {
  switch (sortBy) {
    case 'commissionRate':
      return compareNumbersByOrder(
        left.commissionRate ?? 0,
        right.commissionRate ?? 0,
        order
      );
    case 'email':
      return compareOptionalStrings(
        getStaffEmail(left),
        getStaffEmail(right),
        order
      );
    case 'name':
      return compareOptionalStrings(
        getStaffName(left),
        getStaffName(right),
        order
      );
    case 'role':
      return compareOptionalStrings(
        normalizeStaffRole(left.role),
        normalizeStaffRole(right.role),
        order
      );
    default:
      return compareNumbersByOrder(
        getStaffCreatedAt(left),
        getStaffCreatedAt(right),
        order
      );
  }
}

function sortRowsForQuery(rows: StaffListResponse, queryKey: QueryKey) {
  const sortBy = getQuerySortBy(queryKey);
  const order = getQuerySortOrder(queryKey);

  return [...rows].sort((left, right) =>
    compareStaffRows(left, right, sortBy, order)
  );
}

function updateStaffList(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[] | undefined,
  updater: (
    previous: StaffListResponse | undefined,
    queryKey: QueryKey
  ) => StaffListResponse | undefined
) {
  updateMatchingConvexQueryData<StaffListResponse>(
    queryClient,
    STAFF_LIST_QUERY_NAME,
    (previous, _args, queryKey) => updater(previous, queryKey),
    rollbacks
  );
}

function rollbackFrom(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[]
): () => void {
  return createOptionalOptimisticCacheRollback(queryClient, rollbacks);
}

export function refreshStaffQueriesInBackground(queryClient: QueryClient) {
  void invalidateConvexQueriesForFunctionNames(
    queryClient,
    STAFF_CONVEX_QUERY_NAMES
  );
}

function buildOptimisticUser(
  userId: string,
  body: InviteStaffMemberOptimisticRequest,
  now: number
): NonNullable<StaffMemberRow['user']> {
  return {
    _id: userId as NonNullable<StaffMemberRow['user']>['_id'],
    _creationTime: now,
    email: body.email.trim().toLowerCase(),
    name: getTrimmedName(body.userName) ?? undefined,
    image: getTrimmedName(body.userImage) ?? undefined
  } as NonNullable<StaffMemberRow['user']>;
}

function buildOptimisticInviteRow(
  body: InviteStaffMemberOptimisticRequest
): StaffMemberRow {
  const now = Date.now();
  const memberId = createOptimisticId(OPTIMISTIC_STAFF_MEMBER_ID_PREFIX);
  const userId = createOptimisticId(OPTIMISTIC_STAFF_USER_ID_PREFIX);

  return {
    memberId: memberId as StaffMemberRow['memberId'],
    userId: userId as StaffMemberRow['userId'],
    user: buildOptimisticUser(userId, body, now),
    roleId: body.roleId as StaffMemberRow['roleId'],
    role: getTrimmedName(body.roleName),
    status: 'pending',
    invitedBy: null,
    invitedAt: now,
    acceptedAt: null,
    joinedAt: now,
    dentistId: null,
    color: null,
    commissionRate: null,
    overrides: []
  };
}

export function applyOptimisticStaffInvite(
  queryClient: QueryClient,
  body: InviteStaffMemberOptimisticRequest
): OptimisticStaffInviteSnapshot {
  const optimisticRow = buildOptimisticInviteRow(body);
  const rollbacks: OptimisticCacheRollback[] = [];
  updateStaffList(queryClient, rollbacks, (previous, queryKey) => {
    if (!previous) return previous;
    if (
      previous.some(
        (row) =>
          row.memberId === optimisticRow.memberId ||
          getStaffEmail(row).toLowerCase() ===
            getStaffEmail(optimisticRow).toLowerCase()
      )
    ) {
      return previous;
    }
    if (!matchesListQuery(optimisticRow, queryKey, true)) return previous;

    return sortRowsForQuery([...previous, optimisticRow], queryKey);
  });

  return {
    optimisticMemberId: optimisticRow.memberId,
    rollback: rollbackFrom(queryClient, rollbacks)
  };
}

export function replaceOptimisticStaffInvite(
  queryClient: QueryClient,
  snapshot: OptimisticStaffInviteSnapshot,
  data: InviteStaffMemberResponse
) {
  if (!snapshot.optimisticMemberId) return;
  updateStaffList(queryClient, undefined, (previous, queryKey) => {
    if (!previous) return previous;
    let didReplace = false;
    const rows = previous.flatMap((row) => {
      if (row.memberId !== snapshot.optimisticMemberId) return [row];
      didReplace = true;

      return matchesListQuery(data, queryKey, false) ? [data] : [];
    });

    return didReplace ? sortRowsForQuery(rows, queryKey) : previous;
  });
}

function patchStaffRoleRow(
  row: StaffMemberRow,
  body: UpdateStaffRoleOptimisticRequest | UpdateStaffRoleResponse
): StaffMemberRow {
  const roleName =
    'role' in body
      ? body.role
      : (body as UpdateStaffRoleOptimisticRequest).roleName;

  return {
    ...row,
    roleId: body.roleId as StaffMemberRow['roleId'],
    role: getTrimmedName(roleName),
    overrides: []
  };
}

function updateStaffListRole(
  queryClient: QueryClient,
  memberId: string,
  resolveRow: (row: StaffMemberRow) => StaffMemberRow,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateStaffList(queryClient, rollbacks, (previous, queryKey) => {
    if (!previous?.some((row) => row.memberId === memberId)) return previous;
    const rows = previous.flatMap((row) => {
      if (row.memberId !== memberId) return [row];
      const updated = resolveRow(row);

      return matchesListQuery(updated, queryKey, false) ? [updated] : [];
    });

    return sortRowsForQuery(rows, queryKey);
  });
}

export function applyOptimisticStaffRoleUpdate(
  queryClient: QueryClient,
  memberId: string,
  body: UpdateStaffRoleOptimisticRequest
): OptimisticStaffSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  updateStaffListRole(
    queryClient,
    memberId,
    (row) => patchStaffRoleRow(row, body),
    rollbacks
  );

  return { rollback: rollbackFrom(queryClient, rollbacks) };
}

export function syncStaffRoleUpdateToCache(
  queryClient: QueryClient,
  data: UpdateStaffRoleResponse
) {
  updateStaffListRole(queryClient, data.memberId, () => data);
}

function removeStaffMemberFromLists(
  queryClient: QueryClient,
  memberId: string,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateStaffList(queryClient, rollbacks, (previous) => {
    if (!previous?.some((row) => row.memberId === memberId)) return previous;

    return previous.filter((row) => row.memberId !== memberId);
  });
}

export function applyOptimisticStaffMemberRemove(
  queryClient: QueryClient,
  memberId: string
): OptimisticStaffSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];
  removeStaffMemberFromLists(queryClient, memberId, rollbacks);

  return { rollback: rollbackFrom(queryClient, rollbacks) };
}

export function syncStaffMemberRemoveToCache(
  queryClient: QueryClient,
  memberId: string
) {
  removeStaffMemberFromLists(queryClient, memberId);
}

function getPermissionIdByName(
  queryClient: QueryClient,
  permissionName: string
) {
  const groupedPermissions =
    queryClient.getQueryData<StaffGroupedPermissionsResponse>(
      staffQueries.permissionGroups().queryKey
    );
  for (const group of groupedPermissions?.groups ?? []) {
    const permission = group.permissions.find(
      (item) => item.name === permissionName
    );
    if (permission) return permission.id;
  }

  return null;
}

function buildOptimisticPermissionOverride(
  queryClient: QueryClient,
  previous: StaffMemberPermissionsResponse,
  permissionName: string,
  effect: 'grant' | 'revoke'
): StaffMemberPermissionsResponse['overrides'][number] {
  const existing = previous.overrides.find(
    (item) => item.permissionName === permissionName && item.effect === effect
  );
  const permissionId =
    getPermissionIdByName(queryClient, permissionName) ??
    previous.overrides.find((item) => item.permissionName === permissionName)
      ?.permissionId ??
    createOptimisticId(OPTIMISTIC_STAFF_PERMISSION_ID_PREFIX);

  return {
    id:
      existing?.id ??
      createOptimisticId(OPTIMISTIC_STAFF_PERMISSION_OVERRIDE_ID_PREFIX),
    permissionId,
    permissionName,
    effect
  } as StaffMemberPermissionsResponse['overrides'][number];
}

function buildOptimisticMemberPermissions(
  queryClient: QueryClient,
  previous: StaffMemberPermissionsResponse,
  body: SetStaffMemberPermissionsRequest
): StaffMemberPermissionsResponse {
  const desiredPermissions = [...new Set(body.permissionNames)].sort();
  const desiredSet = new Set(desiredPermissions);
  const rolePermissions = [...previous.rolePermissions].sort();
  const rolePermissionSet = new Set<string>(rolePermissions);
  const overrides: StaffMemberPermissionsResponse['overrides'] = [];
  for (const permissionName of desiredPermissions) {
    if (!rolePermissionSet.has(permissionName)) {
      overrides.push(
        buildOptimisticPermissionOverride(
          queryClient,
          previous,
          permissionName,
          'grant'
        )
      );
    }
  }
  for (const permissionName of rolePermissions) {
    if (!desiredSet.has(permissionName)) {
      overrides.push(
        buildOptimisticPermissionOverride(
          queryClient,
          previous,
          permissionName,
          'revoke'
        )
      );
    }
  }
  overrides.sort((left, right) => {
    const nameCompare = left.permissionName.localeCompare(right.permissionName);

    return nameCompare !== 0
      ? nameCompare
      : left.effect.localeCompare(right.effect);
  });

  return {
    ...previous,
    hasCustomPermissions: overrides.length > 0,
    permissions: desiredPermissions,
    rolePermissions,
    overrides
  };
}

function syncStaffMemberPermissionSummary(
  queryClient: QueryClient,
  permissions:
    | StaffMemberPermissionsResponse
    | SetStaffMemberPermissionsResponse,
  rollbacks?: OptimisticCacheRollback[]
) {
  updateStaffList(queryClient, rollbacks, (previous) => {
    if (!previous?.some((row) => row.memberId === permissions.memberId)) {
      return previous;
    }

    return previous.map((row) =>
      row.memberId === permissions.memberId
        ? {
            ...row,
            overrides: permissions.overrides.map((override) => ({
              id: override.id,
              permission: override.permissionName,
              effect: override.effect
            })) as StaffMemberRow['overrides']
          }
        : row
    );
  });
}

export function applyOptimisticStaffMemberPermissionsUpdate(
  queryClient: QueryClient,
  memberId: string,
  body: SetStaffMemberPermissionsRequest
): OptimisticStaffSnapshot {
  const queryKey = staffQueries.memberPermissions(memberId).queryKey;
  const previous =
    queryClient.getQueryData<StaffMemberPermissionsResponse>(queryKey);
  if (!previous) return { rollback: () => undefined };
  const optimistic = buildOptimisticMemberPermissions(
    queryClient,
    previous,
    body
  );
  const rollbacks: OptimisticCacheRollback[] = [];
  setQueryDataWithOptionalOptimisticRollback<StaffMemberPermissionsResponse>(
    queryClient,
    queryKey,
    () => optimistic,
    rollbacks
  );
  syncStaffMemberPermissionSummary(queryClient, optimistic, rollbacks);

  return { rollback: rollbackFrom(queryClient, rollbacks) };
}

export function syncStaffMemberPermissionsToCache(
  queryClient: QueryClient,
  data: SetStaffMemberPermissionsResponse
) {
  queryClient.setQueryData(
    staffQueries.memberPermissions(data.memberId).queryKey,
    data
  );
  syncStaffMemberPermissionSummary(queryClient, data);
}
