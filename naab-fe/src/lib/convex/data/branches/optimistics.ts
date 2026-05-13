import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  createOptimisticCacheRollback,
  getConvexQueryArgs,
  getListLimit,
  getRecordId,
  isConvexQueryKey,
  isConvexQueryKeyForFunctionName,
  isFirstPageArgs,
  isRecord,
  normalizeOptionalText,
  setQueryDataWithOptionalOptimisticRollback,
  textIncludes,
  updatePaginatedMetaTotal
} from '@/lib/convex/cache-updates';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import type {
  BranchCollectionResponse,
  BranchListItem,
  BranchListResponse,
  BranchResponse,
  GetBranchCollectionQueryParams,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from '@/lib/convex/data/branches/types';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const BRANCH_LIST_QUERY_NAME = getFunctionName(convexApi.branches.listPage);
const BRANCH_COLLECTION_QUERY_NAME = getFunctionName(convexApi.branches.list);

export interface OptimisticBranchUpdateSnapshot {
  optimisticBranch: BranchResponse | null;
  rollback: () => void;
}

function applyBranchUpdate(
  branch: BranchResponse,
  body: UpdateBranchRequest
): BranchResponse {
  const next: BranchResponse = {
    ...branch,
    updatedAt: new Date().toISOString()
  };

  if (body.name !== undefined) {
    next.name = body.name.trim();
  }
  if (body.code !== undefined) {
    next.code = body.code.trim();
  }
  if (body.phone !== undefined) {
    next.phone = normalizeOptionalText(body.phone);
  }
  if (body.email !== undefined) {
    next.email = normalizeOptionalText(body.email);
  }
  if (body.address !== undefined) {
    next.address = normalizeOptionalText(body.address);
  }
  if (body.city !== undefined) {
    next.city = normalizeOptionalText(body.city);
  }
  if (body.state !== undefined) {
    next.state = normalizeOptionalText(body.state);
  }
  if (body.postalCode !== undefined) {
    next.postalCode = normalizeOptionalText(body.postalCode);
  }
  if (body.country !== undefined) {
    next.country = normalizeOptionalText(body.country);
  }
  if (body.isMain !== undefined) {
    next.isMain = body.isMain;
  }
  if (body.isActive !== undefined) {
    next.isActive = body.isActive;
  }

  return next;
}

function getBranchDetailQueryKey(branchId: string): QueryKey | null {
  return branchId ? branchQueries.detail(branchId).queryKey : null;
}

function getCachedBranch(
  queryClient: QueryClient,
  branchId: string
): BranchResponse | null {
  const detailQueryKey = getBranchDetailQueryKey(branchId);
  if (detailQueryKey) {
    const detail = queryClient.getQueryData<BranchResponse>(detailQueryKey);
    if (detail) {
      return detail;
    }
  }

  const listQueries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, BRANCH_LIST_QUERY_NAME)
  });
  for (const query of listQueries) {
    const list = queryClient.getQueryData<BranchListResponse>(query.queryKey);
    const branch = list?.data.find((item) => item.id === branchId);
    if (branch) {
      return branch;
    }
  }

  const collectionQueries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        BRANCH_COLLECTION_QUERY_NAME
      )
  });
  for (const query of collectionQueries) {
    const collection = queryClient.getQueryData<BranchCollectionResponse>(
      query.queryKey
    );
    const branch = collection?.find((item) => item.id === branchId);
    if (branch) {
      return branch;
    }
  }

  return null;
}

function matchesBranchSearch(
  branch: BranchListItem,
  search: string | undefined
): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return (
    textIncludes(branch.name, needle) ||
    textIncludes(branch.code, needle) ||
    textIncludes(branch.phone, needle) ||
    textIncludes(branch.address, needle) ||
    textIncludes(branch.email, needle) ||
    textIncludes(branch.city, needle)
  );
}

function hasBranchInformation(branch: BranchListItem): boolean {
  return Boolean(branch.phone?.trim() || branch.address?.trim());
}

function matchesBranchListArgs(
  branch: BranchListItem,
  args: GetBranchesQueryParams,
  isExistingListItem: boolean
): boolean {
  if (args.includeInactive !== true && !branch.isActive) {
    return false;
  }
  if (args.isActive !== undefined && branch.isActive !== args.isActive) {
    return false;
  }
  if (args.isMain !== undefined && branch.isMain !== args.isMain) {
    return false;
  }
  if (
    args.hasInformation !== undefined &&
    hasBranchInformation(branch) !== args.hasInformation
  ) {
    return false;
  }
  if (!matchesBranchSearch(branch, args.search)) {
    return false;
  }
  if (args.filter && !isExistingListItem) {
    return false;
  }

  return true;
}

function getBranchSortValue(
  branch: BranchListItem,
  sortBy: GetBranchesQueryParams['sortBy']
): number | string {
  switch (sortBy) {
    case 'name':
      return branch.name.toLowerCase();
    case 'phone':
      return branch.phone?.toLowerCase() ?? '';
    case 'address':
      return branch.address?.toLowerCase() ?? '';
    case 'isActive':
      return Number(branch.isActive);
    case 'createdAt':
    default:
      return Date.parse(branch.createdAt);
  }
}

function sortBranchListData(
  data: BranchListItem[],
  args: GetBranchesQueryParams
): BranchListItem[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder = args.sortOrder ?? 'desc';

  return [...data].sort((left, right) => {
    const leftValue = getBranchSortValue(left, sortBy);
    const rightValue = getBranchSortValue(right, sortBy);
    const comparison =
      typeof leftValue === 'number' && typeof rightValue === 'number'
        ? leftValue - rightValue
        : String(leftValue).localeCompare(String(rightValue), undefined, {
            sensitivity: 'base'
          });

    return sortOrder === 'asc' ? comparison : -comparison;
  });
}

function upsertBranchInList(
  previous: BranchListResponse | undefined,
  branch: BranchResponse,
  args: GetBranchesQueryParams
): BranchListResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.data.findIndex(
    (item) => item.id === branch.id
  );
  const shouldInclude = matchesBranchListArgs(
    branch,
    args,
    existingIndex !== -1
  );

  if (!shouldInclude) {
    return existingIndex === -1
      ? previous
      : {
          ...previous,
          data: previous.data.filter((item) => item.id !== branch.id),
          meta: updatePaginatedMetaTotal(previous.meta, -1)
        };
  }

  if (existingIndex === -1 && !isFirstPageArgs(args)) {
    return {
      ...previous,
      meta: updatePaginatedMetaTotal(previous.meta, 1)
    };
  }

  const data =
    existingIndex === -1
      ? [branch, ...previous.data]
      : previous.data.map((item) => (item.id === branch.id ? branch : item));
  const sortedData = sortBranchListData(data, args).slice(
    0,
    getListLimit(args, previous.meta, previous.data.length)
  );

  return {
    ...previous,
    data: sortedData,
    meta:
      existingIndex === -1
        ? updatePaginatedMetaTotal(previous.meta, 1)
        : previous.meta
  };
}

function matchesBranchCollectionArgs(
  branch: BranchResponse,
  args: GetBranchCollectionQueryParams
): boolean {
  return args.includeInactive === true || branch.isActive;
}

function sortBranchCollection(
  data: BranchCollectionResponse
): BranchCollectionResponse {
  return [...data].sort(
    (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)
  );
}

function upsertBranchInCollection(
  previous: BranchCollectionResponse | undefined,
  branch: BranchResponse,
  args: GetBranchCollectionQueryParams
): BranchCollectionResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.findIndex((item) => item.id === branch.id);
  const shouldInclude = matchesBranchCollectionArgs(branch, args);

  if (!shouldInclude) {
    return existingIndex === -1
      ? previous
      : previous.filter((item) => item.id !== branch.id);
  }

  const data =
    existingIndex === -1
      ? [branch, ...previous]
      : previous.map((item) => (item.id === branch.id ? branch : item));

  return sortBranchCollection(data);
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

function patchBranchFields(
  record: Record<string, unknown>,
  branch: BranchResponse
): Record<string, unknown> {
  let next = record;

  for (const key of [
    'name',
    'code',
    'phone',
    'email',
    'address',
    'city',
    'state',
    'postalCode',
    'country',
    'isMain',
    'isActive',
    'updatedAt'
  ] as const) {
    if (Object.prototype.hasOwnProperty.call(next, key)) {
      next = setRecordValue(record, next, key, branch[key]);
    }
  }

  return next;
}

function syncBranchInRecord(
  value: Record<string, unknown>,
  branch: BranchResponse
): Record<string, unknown> {
  let next = value;

  for (const [key, child] of Object.entries(value)) {
    const syncedChild = syncBranchInCachedValue(child, branch);
    if (syncedChild !== child) {
      next = setRecordValue(value, next, key, syncedChild);
    }
  }

  if (getRecordId(next) === branch.id) {
    next = patchBranchFields(next, branch);
  }

  if (next.branchId === branch.id) {
    if (Object.prototype.hasOwnProperty.call(next, 'branchName')) {
      next = setRecordValue(value, next, 'branchName', branch.name);
    }
    if (isRecord(next.branch)) {
      const syncedBranch = patchBranchFields(next.branch, branch);
      if (syncedBranch !== next.branch) {
        next = setRecordValue(value, next, 'branch', syncedBranch);
      }
    }
  }

  return next;
}

function syncBranchInCachedValue(
  value: unknown,
  branch: BranchResponse
): unknown {
  if (Array.isArray(value)) {
    let didChange = false;
    const data = value.map((entry) => {
      const syncedEntry = syncBranchInCachedValue(entry, branch);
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

  const syncedRecord = syncBranchInRecord(value, branch);

  return syncedRecord === value ? value : syncedRecord;
}

function syncBranchAcrossConvexQueries(
  queryClient: QueryClient,
  branch: BranchResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKey(query.queryKey) &&
      !isConvexQueryKeyForFunctionName(
        query.queryKey,
        BRANCH_LIST_QUERY_NAME
      ) &&
      !isConvexQueryKeyForFunctionName(
        query.queryKey,
        BRANCH_COLLECTION_QUERY_NAME
      )
  });

  for (const query of queries) {
    const updater = (previous: unknown) =>
      syncBranchInCachedValue(previous, branch);

    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      query.queryKey,
      updater,
      rollbacks
    );
  }
}

function syncBranchLists(
  queryClient: QueryClient,
  branch: BranchResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(query.queryKey, BRANCH_LIST_QUERY_NAME)
  });

  for (const query of queries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (!args) {
      continue;
    }

    const updater = (previous: BranchListResponse | undefined) =>
      upsertBranchInList(previous, branch, args as GetBranchesQueryParams);

    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      query.queryKey,
      updater,
      rollbacks
    );
  }
}

function syncBranchCollections(
  queryClient: QueryClient,
  branch: BranchResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) =>
      isConvexQueryKeyForFunctionName(
        query.queryKey,
        BRANCH_COLLECTION_QUERY_NAME
      )
  });

  for (const query of queries) {
    const args = getConvexQueryArgs(query.queryKey);
    if (!args) {
      continue;
    }

    const updater = (previous: BranchCollectionResponse | undefined) =>
      upsertBranchInCollection(
        previous,
        branch,
        args as GetBranchCollectionQueryParams
      );

    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      query.queryKey,
      updater,
      rollbacks
    );
  }
}

function createNoopSnapshot(): OptimisticBranchUpdateSnapshot {
  return {
    optimisticBranch: null,
    rollback: () => undefined
  };
}

export function syncBranchToCache(
  queryClient: QueryClient,
  branch: BranchResponse
): void {
  const detailQueryKey = getBranchDetailQueryKey(branch.id);
  if (detailQueryKey) {
    queryClient.setQueryData(detailQueryKey, branch);
  }

  syncBranchLists(queryClient, branch);
  syncBranchCollections(queryClient, branch);
  syncBranchAcrossConvexQueries(queryClient, branch);
}

export function shouldOptimisticallyUpdateBranch(
  queryClient: QueryClient,
  branchId: string,
  body: UpdateBranchRequest
): boolean {
  const cachedBranch = getCachedBranch(queryClient, branchId);
  if (!cachedBranch) {
    return false;
  }
  if (body.name === undefined) {
    return true;
  }

  return body.name.trim() === cachedBranch.name.trim();
}

export function applyOptimisticBranchUpdate(
  queryClient: QueryClient,
  branchId: string,
  body: UpdateBranchRequest
): OptimisticBranchUpdateSnapshot {
  const cachedBranch = getCachedBranch(queryClient, branchId);
  if (
    !cachedBranch ||
    !shouldOptimisticallyUpdateBranch(queryClient, branchId, body)
  ) {
    return createNoopSnapshot();
  }

  const optimisticBranch = applyBranchUpdate(cachedBranch, body);
  const rollbacks: OptimisticCacheRollback[] = [];
  const detailQueryKey = getBranchDetailQueryKey(branchId);
  if (detailQueryKey) {
    setQueryDataWithOptionalOptimisticRollback<BranchResponse>(
      queryClient,
      detailQueryKey,
      () => optimisticBranch,
      rollbacks
    );
  }

  syncBranchLists(queryClient, optimisticBranch, rollbacks);
  syncBranchCollections(queryClient, optimisticBranch, rollbacks);
  syncBranchAcrossConvexQueries(queryClient, optimisticBranch, rollbacks);

  return {
    optimisticBranch,
    rollback:
      rollbacks.length > 0
        ? createOptimisticCacheRollback(queryClient, rollbacks)
        : () => undefined
  };
}

export function replaceOptimisticBranchUpdate(
  queryClient: QueryClient,
  _snapshot: OptimisticBranchUpdateSnapshot,
  data: UpdateBranchResponse
): void {
  syncBranchToCache(queryClient, data);
}
