import { api as convexApi } from '@/lib/convex/api';
import {
  type OptimisticCacheRollback,
  compareNumbersByOrder,
  compareOptionalStrings,
  createOptimisticMutationSnapshot,
  getListLimit,
  getRecordId,
  isConvexQueryKey,
  isConvexQueryKeyForFunctionName,
  isConvexQueryKeyForFunctionNames,
  isFirstPageArgs,
  isRecord,
  normalizeOptionalText,
  setQueryDataWithOptionalOptimisticRollback,
  textIncludes,
  updateMatchingConvexQueryData,
  updatePaginatedMetaTotal
} from '@/lib/convex/optimistics';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import type {
  BranchCollectionItem,
  BranchCollectionResponse,
  BranchListItem,
  BranchListResponse,
  BranchResponse,
  GetBranchesQueryParams,
  UpdateBranchRequest,
  UpdateBranchResponse
} from '@/lib/convex/data/branches/types';
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { getFunctionName } from 'convex/server';

const BRANCH_LIST_QUERY_NAME = getFunctionName(convexApi.branches.listPage);
const BRANCH_COLLECTION_QUERY_NAME = getFunctionName(convexApi.branches.list);
const BRANCH_SYNC_EXCLUDED_QUERY_NAMES = new Set([
  BRANCH_LIST_QUERY_NAME,
  BRANCH_COLLECTION_QUERY_NAME
]);
const BRANCH_OPTIONAL_TEXT_KEYS = [
  'phone',
  'email',
  'address',
  'city',
  'state',
  'postalCode',
  'country'
] as const;
const BRANCH_PATCH_KEYS = [
  'name',
  'code',
  ...BRANCH_OPTIONAL_TEXT_KEYS,
  'isMain',
  'updatedAt'
] as const;

interface OptimisticBranchUpdateSnapshot {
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
  if (body.name !== undefined) next.name = body.name.trim();
  if (body.code !== undefined) next.code = body.code.trim();
  for (const key of BRANCH_OPTIONAL_TEXT_KEYS) {
    if (body[key] !== undefined) {
      next[key] = normalizeOptionalText(body[key]);
    }
  }
  if (body.isMain !== undefined) next.isMain = body.isMain;

  return next;
}

function getBranchDetailQueryKey(branchId: string): QueryKey | null {
  return branchId ? branchQueries.detail(branchId).queryKey : null;
}

function findCachedBranch<T>(
  queryClient: QueryClient,
  queryName: string,
  select: (value: T | undefined) => BranchResponse | undefined
): BranchResponse | null {
  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) =>
      isConvexQueryKeyForFunctionName(entry.queryKey, queryName)
  })) {
    const branch = select(queryClient.getQueryData<T>(query.queryKey));
    if (branch) {
      return branch;
    }
  }

  return null;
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

  return (
    findCachedBranch<BranchListResponse>(
      queryClient,
      BRANCH_LIST_QUERY_NAME,
      (list) =>
        list?.data.find((item: BranchListItem) => item.id === branchId) as
          | BranchResponse
          | undefined
    ) ??
    findCachedBranch<BranchCollectionResponse>(
      queryClient,
      BRANCH_COLLECTION_QUERY_NAME,
      (collection) =>
        collection?.find((item: BranchCollectionItem) => item.id === branchId)
    ) ??
    null
  );
}

function matchesBranchSearch(
  branch: BranchListItem,
  search: string | undefined
): boolean {
  const needle = search?.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return [
    branch.name,
    branch.code,
    branch.phone,
    branch.address,
    branch.email,
    branch.city
  ].some((value) => textIncludes(value, needle));
}

function matchesBranchListArgs(
  branch: BranchListItem,
  args: GetBranchesQueryParams,
  isExistingListItem: boolean
): boolean {
  if (args.isActive !== undefined && branch.isActive !== args.isActive) {
    return false;
  }
  if (args.isMain !== undefined && branch.isMain !== args.isMain) {
    return false;
  }
  if (
    args.hasInformation !== undefined &&
    Boolean(branch.phone?.trim() || branch.address?.trim()) !==
      args.hasInformation
  ) {
    return false;
  }
  if (!matchesBranchSearch(branch, args.search)) {
    return false;
  }

  return !(args.filter && !isExistingListItem);
}

function sortBranchListData(
  data: BranchListItem[],
  args: GetBranchesQueryParams
): BranchListItem[] {
  const sortBy = args.sortBy ?? 'createdAt';
  const sortOrder = args.sortOrder ?? 'desc';

  return [...data].sort((left, right) => {
    switch (sortBy) {
      case 'name':
        return compareOptionalStrings(left.name, right.name, sortOrder);
      case 'phone':
        return compareOptionalStrings(left.phone, right.phone, sortOrder);
      case 'address':
        return compareOptionalStrings(left.address, right.address, sortOrder);
      case 'createdAt':
      default:
        return compareNumbersByOrder(
          Date.parse(left.createdAt),
          Date.parse(right.createdAt),
          sortOrder
        );
    }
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
    (item: BranchListItem) => item.id === branch.id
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
          data: previous.data.filter(
            (item: BranchListItem) => item.id !== branch.id
          ),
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
      : previous.data.map((item: BranchListItem) =>
          item.id === branch.id ? branch : item
        );

  return {
    ...previous,
    data: sortBranchListData(data, args).slice(
      0,
      getListLimit(args, previous.meta, previous.data.length)
    ),
    meta:
      existingIndex === -1
        ? updatePaginatedMetaTotal(previous.meta, 1)
        : previous.meta
  };
}

function upsertBranchInCollection(
  previous: BranchCollectionResponse | undefined,
  branch: BranchResponse
): BranchCollectionResponse | undefined {
  if (!previous) {
    return previous;
  }

  const existingIndex = previous.findIndex(
    (item: BranchCollectionItem) => item.id === branch.id
  );
  const shouldInclude = branch.isActive;

  if (!shouldInclude) {
    return existingIndex === -1
      ? previous
      : previous.filter((item: BranchCollectionItem) => item.id !== branch.id);
  }

  const data =
    existingIndex === -1
      ? [branch, ...previous]
      : previous.map((item: BranchCollectionItem) =>
          item.id === branch.id ? branch : item
        );

  return [...data].sort(
    (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)
  );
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

  for (const key of BRANCH_PATCH_KEYS) {
    if (Object.hasOwn(next, key)) {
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
    if (Object.hasOwn(next, 'branchName')) {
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

function syncBranchCaches(
  queryClient: QueryClient,
  branch: BranchResponse,
  rollbacks?: OptimisticCacheRollback[]
): void {
  updateMatchingConvexQueryData<BranchListResponse>(
    queryClient,
    BRANCH_LIST_QUERY_NAME,
    (previous, args) =>
      args
        ? upsertBranchInList(previous, branch, args as GetBranchesQueryParams)
        : previous,
    rollbacks
  );
  updateMatchingConvexQueryData<BranchCollectionResponse>(
    queryClient,
    BRANCH_COLLECTION_QUERY_NAME,
    (previous, args) =>
      args
        ? upsertBranchInCollection(previous, branch)
        : previous,
    rollbacks
  );

  for (const query of queryClient.getQueryCache().findAll({
    predicate: (entry) =>
      isConvexQueryKey(entry.queryKey) &&
      !isConvexQueryKeyForFunctionNames(
        entry.queryKey,
        BRANCH_SYNC_EXCLUDED_QUERY_NAMES
      )
  })) {
    setQueryDataWithOptionalOptimisticRollback(
      queryClient,
      query.queryKey,
      (previous) => syncBranchInCachedValue(previous, branch),
      rollbacks
    );
  }
}

export function syncBranchToCache(
  queryClient: QueryClient,
  branch: BranchResponse
): void {
  const detailQueryKey = getBranchDetailQueryKey(branch.id);
  if (detailQueryKey) {
    queryClient.setQueryData(detailQueryKey, branch);
  }

  syncBranchCaches(queryClient, branch);
}

export function applyOptimisticBranchUpdate(
  queryClient: QueryClient,
  branchId: string,
  body: UpdateBranchRequest
): OptimisticBranchUpdateSnapshot {
  const cachedBranch = getCachedBranch(queryClient, branchId);
  if (
    !cachedBranch ||
    (body.name !== undefined &&
      body.name.trim() !== cachedBranch.name.trim())
  ) {
    return { optimisticBranch: null, rollback: () => undefined };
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

  syncBranchCaches(queryClient, optimisticBranch, rollbacks);

  return createOptimisticMutationSnapshot(queryClient, rollbacks, {
    optimisticBranch
  });
}

export function replaceOptimisticBranchUpdate(
  queryClient: QueryClient,
  _snapshot: OptimisticBranchUpdateSnapshot,
  data: UpdateBranchResponse
): void {
  syncBranchToCache(queryClient, data);
}
