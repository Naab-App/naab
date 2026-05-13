import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  createOptimisticId,
  getConvexQueryArgs,
  invalidateConvexQueriesForFunctionNames,
  isConvexQueryKeyForFunctionName,
  setQueryDataWithOptionalOptimisticRollback
} from '@/lib/convex/cache-updates';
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
  UpdateStaffRoleOptimisticRequest,
  UpdateStaffRoleResponse
} from '@/lib/convex/data/staff/types';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const OPTIMISTIC_STAFF_MEMBER_ID_PREFIX = 'optimistic-staff-member:';
const OPTIMISTIC_STAFF_USER_ID_PREFIX = 'optimistic-staff-user:';
const OPTIMISTIC_STAFF_PERMISSION_OVERRIDE_ID_PREFIX =
  'optimistic-staff-permission-override:';
const OPTIMISTIC_STAFF_PERMISSION_ID_PREFIX = 'optimistic-staff-permission:';

const STAFF_LIST_QUERY_NAME = getFunctionName(convexApi.clinicMembers.list);
const STAFF_CONTEXT_QUERY_NAME = getFunctionName(
  convexApi.clinicMembers.getContext
);
const STAFF_MEMBER_PERMISSIONS_QUERY_NAME = getFunctionName(
  convexApi.memberPermissions.getMember
);

const STAFF_CONVEX_QUERY_NAMES = new Set([
  STAFF_LIST_QUERY_NAME,
  STAFF_CONTEXT_QUERY_NAME,
  STAFF_MEMBER_PERMISSIONS_QUERY_NAME
]);

interface OptimisticStaffSnapshot {
  rollback: () => void;
}

interface OptimisticStaffInviteSnapshot extends OptimisticStaffSnapshot {
  optimisticMemberId: string | null;
}

type StaffRoleFilter =
  | 'owner'
  | 'admin'
  | 'dentist'
  | 'receptionist'
  | 'member';
type StaffSortBy = 'commissionRate' | 'createdAt' | 'email' | 'name' | 'role';
type StaffSortOrder = 'asc' | 'desc';

function createNoopSnapshot(): OptimisticStaffSnapshot {
  return { rollback: () => undefined };
}

export function invalidateStaffConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    STAFF_CONVEX_QUERY_NAMES
  );
}

export function refreshStaffQueriesInBackground(queryClient: QueryClient) {
  void invalidateStaffConvexQueries(queryClient);
}

function getStaffListQueries(queryClient: QueryClient) {
  return queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, STAFF_LIST_QUERY_NAME)
  });
}

function normalizeString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : null;
}

function normalizeStaffRole(value: unknown): StaffRoleFilter {
  switch (normalizeString(value)?.toLowerCase()) {
    case 'owner':
      return 'owner';
    case 'admin':
      return 'admin';
    case 'dentist':
      return 'dentist';
    case 'receptionist':
      return 'receptionist';
    default:
      return 'member';
  }
}

function getStaffName(row: StaffMemberRow): string {
  const user = row.user;
  if (!user) {
    return '';
  }

  const fromName = normalizeString(user.name);
  if (fromName) {
    return fromName;
  }

  return [user.firstName, user.lastName]
    .filter((value): value is string => typeof value === 'string')
    .join(' ')
    .trim();
}

function getStaffEmail(row: StaffMemberRow): string {
  return row.user?.email?.trim() ?? '';
}

function getStaffCreatedAt(row: StaffMemberRow): number {
  return row.acceptedAt ?? row.invitedAt ?? row.joinedAt;
}

function getQueryArgString(queryKey: QueryKey, key: string): string | null {
  const args = getConvexQueryArgs(queryKey);

  return args ? normalizeString(args[key]) : null;
}

function getQueryRoleFilter(queryKey: QueryKey): StaffRoleFilter | null {
  const role = getQueryArgString(queryKey, 'role');

  return role ? normalizeStaffRole(role) : null;
}

function getQuerySortBy(queryKey: QueryKey): StaffSortBy {
  const sortBy = getQueryArgString(queryKey, 'sortBy');
  switch (sortBy) {
    case 'commissionRate':
    case 'createdAt':
    case 'email':
    case 'name':
    case 'role':
      return sortBy;
    default:
      return 'createdAt';
  }
}

function getQuerySortOrder(queryKey: QueryKey): StaffSortOrder {
  return getQueryArgString(queryKey, 'sortOrder') === 'asc' ? 'asc' : 'desc';
}

function hasAdvancedFilter(queryKey: QueryKey): boolean {
  return getQueryArgString(queryKey, 'filter') !== null;
}

function matchesRoleFilter(
  row: StaffMemberRow,
  role: StaffRoleFilter | null
): boolean {
  if (!role) {
    return true;
  }

  if (role === 'dentist') {
    return normalizeStaffRole(row.role) === 'dentist' || row.dentistId !== null;
  }

  return normalizeStaffRole(row.role) === role;
}

function matchesSearch(row: StaffMemberRow, search: string | null): boolean {
  if (!search) {
    return true;
  }

  const needle = search.toLowerCase();

  return [getStaffName(row), getStaffEmail(row), normalizeStaffRole(row.role)]
    .map((value) => value.toLowerCase())
    .some((value) => value.includes(needle));
}

function shouldAddRowToList(row: StaffMemberRow, queryKey: QueryKey): boolean {
  if (hasAdvancedFilter(queryKey)) {
    return false;
  }

  return (
    matchesRoleFilter(row, getQueryRoleFilter(queryKey)) &&
    matchesSearch(row, getQueryArgString(queryKey, 'search'))
  );
}

function shouldKeepUpdatedRowInList(
  row: StaffMemberRow,
  queryKey: QueryKey
): boolean {
  return (
    matchesRoleFilter(row, getQueryRoleFilter(queryKey)) &&
    matchesSearch(row, getQueryArgString(queryKey, 'search'))
  );
}

function compareStrings(left: string, right: string, order: StaffSortOrder) {
  const result = left.localeCompare(right, undefined, {
    sensitivity: 'base'
  });

  return order === 'asc' ? result : -result;
}

function compareNumbers(left: number, right: number, order: StaffSortOrder) {
  const result = left - right;

  return order === 'asc' ? result : -result;
}

function compareStaffRows(
  left: StaffMemberRow,
  right: StaffMemberRow,
  sortBy: StaffSortBy,
  order: StaffSortOrder
): number {
  switch (sortBy) {
    case 'commissionRate':
      return compareNumbers(
        left.commissionRate ?? 0,
        right.commissionRate ?? 0,
        order
      );
    case 'email':
      return compareStrings(getStaffEmail(left), getStaffEmail(right), order);
    case 'name':
      return compareStrings(getStaffName(left), getStaffName(right), order);
    case 'role':
      return compareStrings(
        normalizeStaffRole(left.role),
        normalizeStaffRole(right.role),
        order
      );
    case 'createdAt':
    default:
      return compareNumbers(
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

function applyStaffListUpdate(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[] | undefined,
  updater: (
    previous: StaffListResponse | undefined,
    queryKey: QueryKey
  ) => StaffListResponse | undefined
) {
  for (const query of getStaffListQueries(queryClient)) {
    setQueryDataWithOptionalOptimisticRollback<StaffListResponse>(
      queryClient,
      query.queryKey,
      (previous) => updater(previous, query.queryKey),
      rollbacks
    );
  }
}

function createRollback(
  queryClient: QueryClient,
  rollbacks: OptimisticCacheRollback[]
) {
  return rollbacks.length > 0
    ? createOptimisticCacheRollback(queryClient, rollbacks)
    : () => undefined;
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
    name: normalizeString(body.userName) ?? undefined,
    image: normalizeString(body.userImage) ?? undefined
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
    role: normalizeString(body.roleName),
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

  applyStaffListUpdate(queryClient, rollbacks, (previous, queryKey) => {
    if (!previous) {
      return previous;
    }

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

    if (!shouldAddRowToList(optimisticRow, queryKey)) {
      return previous;
    }

    return sortRowsForQuery([...previous, optimisticRow], queryKey);
  });

  return {
    optimisticMemberId: optimisticRow.memberId,
    rollback: createRollback(queryClient, rollbacks)
  };
}

export function replaceOptimisticStaffInvite(
  queryClient: QueryClient,
  snapshot: OptimisticStaffInviteSnapshot,
  data: InviteStaffMemberResponse
) {
  if (!snapshot.optimisticMemberId) {
    return;
  }

  applyStaffListUpdate(queryClient, undefined, (previous, queryKey) => {
    if (!previous) {
      return previous;
    }

    let didReplace = false;
    const rows = previous.map((row) => {
      if (row.memberId !== snapshot.optimisticMemberId) {
        return row;
      }

      didReplace = true;

      return {
        ...row,
        memberId: data.memberId as StaffMemberRow['memberId'],
        userId: data.userId as StaffMemberRow['userId'],
        user: row.user
          ? {
              ...row.user,
              _id: data.userId as NonNullable<StaffMemberRow['user']>['_id']
            }
          : row.user
      };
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
    role: normalizeString(roleName),
    overrides: []
  };
}

export function applyOptimisticStaffRoleUpdate(
  queryClient: QueryClient,
  memberId: string,
  body: UpdateStaffRoleOptimisticRequest
): OptimisticStaffSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];

  applyStaffListUpdate(queryClient, rollbacks, (previous, queryKey) => {
    if (!previous?.some((row) => row.memberId === memberId)) {
      return previous;
    }

    const rows = previous.flatMap((row) => {
      if (row.memberId !== memberId) {
        return [row];
      }

      const updated = patchStaffRoleRow(row, body);

      return shouldKeepUpdatedRowInList(updated, queryKey) ? [updated] : [];
    });

    return sortRowsForQuery(rows, queryKey);
  });

  return { rollback: createRollback(queryClient, rollbacks) };
}

export function syncStaffRoleUpdateToCache(
  queryClient: QueryClient,
  data: UpdateStaffRoleResponse
) {
  applyStaffListUpdate(queryClient, undefined, (previous, queryKey) => {
    if (!previous?.some((row) => row.memberId === data.memberId)) {
      return previous;
    }

    const rows = previous.flatMap((row) => {
      if (row.memberId !== data.memberId) {
        return [row];
      }

      const updated = patchStaffRoleRow(row, data);

      return shouldKeepUpdatedRowInList(updated, queryKey) ? [updated] : [];
    });

    return sortRowsForQuery(rows, queryKey);
  });
}

function removeStaffMemberFromLists(
  queryClient: QueryClient,
  memberId: string,
  rollbacks?: OptimisticCacheRollback[]
) {
  applyStaffListUpdate(queryClient, rollbacks, (previous) => {
    if (!previous?.some((row) => row.memberId === memberId)) {
      return previous;
    }

    return previous.filter((row) => row.memberId !== memberId);
  });
}

export function applyOptimisticStaffMemberRemove(
  queryClient: QueryClient,
  memberId: string
): OptimisticStaffSnapshot {
  const rollbacks: OptimisticCacheRollback[] = [];

  removeStaffMemberFromLists(queryClient, memberId, rollbacks);

  return { rollback: createRollback(queryClient, rollbacks) };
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
    if (permission) {
      return permission.id;
    }
  }

  return null;
}

function getExistingPermissionId(
  previous: StaffMemberPermissionsResponse,
  permissionName: string
) {
  const override = previous.overrides.find(
    (item) => item.permissionName === permissionName
  );

  return override?.permissionId ?? null;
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
    getExistingPermissionId(previous, permissionName) ??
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
    if (rolePermissionSet.has(permissionName)) {
      continue;
    }

    overrides.push(
      buildOptimisticPermissionOverride(
        queryClient,
        previous,
        permissionName,
        'grant'
      )
    );
  }

  for (const permissionName of rolePermissions) {
    if (desiredSet.has(permissionName)) {
      continue;
    }

    overrides.push(
      buildOptimisticPermissionOverride(
        queryClient,
        previous,
        permissionName,
        'revoke'
      )
    );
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

function toStaffRowOverrides(
  permissions:
    | StaffMemberPermissionsResponse
    | SetStaffMemberPermissionsResponse
): StaffMemberRow['overrides'] {
  return permissions.overrides.map((override) => ({
    id: override.id,
    permission: override.permissionName,
    effect: override.effect
  })) as StaffMemberRow['overrides'];
}

function syncStaffMemberPermissionSummary(
  queryClient: QueryClient,
  permissions:
    | StaffMemberPermissionsResponse
    | SetStaffMemberPermissionsResponse,
  rollbacks?: OptimisticCacheRollback[]
) {
  applyStaffListUpdate(queryClient, rollbacks, (previous) => {
    if (!previous?.some((row) => row.memberId === permissions.memberId)) {
      return previous;
    }

    return previous.map((row) =>
      row.memberId === permissions.memberId
        ? { ...row, overrides: toStaffRowOverrides(permissions) }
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
  if (!previous) {
    return createNoopSnapshot();
  }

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

  return { rollback: createRollback(queryClient, rollbacks) };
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
