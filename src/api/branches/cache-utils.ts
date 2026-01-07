import type { QueryClient } from '@tanstack/react-query';

import { branchesKeys } from './keys';
import type {
  BranchListResponse,
  BranchResponse,
  CreateBranchRequest,
  UpdateBranchRequest
} from './types';

export interface BranchOptimisticContext {
  previousBranch: BranchResponse | undefined;
  previousLists: Map<string, BranchListResponse>;
}

/**
 * Saves all list queries matching the branches lists key to a Map for rollback.
 * Must be called BEFORE any mutations to capture the original state.
 */
function saveAllListQueries(
  queryClient: QueryClient
): Map<string, BranchListResponse> {
  const allListQueries = queryClient.getQueriesData<BranchListResponse>({
    queryKey: branchesKeys.lists()
  });

  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [JSON.stringify(key), data as BranchListResponse])
  );
}

/**
 * Restores all list queries from a previously saved Map.
 * Used for rollback on error.
 */
function restoreAllListQueries(
  queryClient: QueryClient,
  previousLists: Map<string, BranchListResponse>
): void {
  for (const [keyStr, data] of previousLists) {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  }
}

export async function onMutateCreateBranch(
  queryClient: QueryClient,
  newBranch: CreateBranchRequest
): Promise<BranchOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: branchesKeys.lists() });

  // Save ALL list queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);

  // Create optimistic branch
  const optimisticBranch: BranchListResponse['data'][number] = {
    id: crypto.randomUUID(),
    organizationId: '',
    name: newBranch.name,
    code: newBranch.code,
    address: newBranch.address ?? null,
    phone: newBranch.phone ?? null,
    email: newBranch.email ?? null,
    city: newBranch.city ?? null,
    state: newBranch.state ?? null,
    postalCode: newBranch.postalCode ?? null,
    country: newBranch.country ?? null,
    isMain: newBranch.isMain ?? false,
    isActive: newBranch.isActive ?? true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  // Update all list caches optimistically
  queryClient.setQueriesData<BranchListResponse>(
    { queryKey: branchesKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: [optimisticBranch, ...old.data],
        meta: {
          ...old.meta,
          total: old.meta.total + 1
        }
      };
    }
  );

  return { previousBranch: undefined, previousLists };
}

export async function onMutateUpdateBranch(
  queryClient: QueryClient,
  branchId: string,
  updates: Partial<UpdateBranchRequest>
): Promise<BranchOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: branchesKeys.detail(branchId) });
  await queryClient.cancelQueries({ queryKey: branchesKeys.lists() });

  const previousBranch = queryClient.getQueryData<BranchResponse>(
    branchesKeys.detail(branchId)
  );

  // Save ALL list queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);

  // Update detail cache optimistically
  if (previousBranch) {
    queryClient.setQueryData<BranchResponse>(branchesKeys.detail(branchId), {
      ...previousBranch,
      ...updates,
      updatedAt: new Date().toISOString()
    } as BranchResponse);
  }

  // Update all list caches optimistically
  queryClient.setQueriesData<BranchListResponse>(
    { queryKey: branchesKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((branch) =>
          branch.id === branchId
            ? { ...branch, ...updates, updatedAt: new Date().toISOString() }
            : branch
        )
      };
    }
  );

  return { previousBranch, previousLists };
}

export async function onMutateDeleteBranch(
  queryClient: QueryClient,
  branchId: string
): Promise<BranchOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: branchesKeys.detail(branchId) });
  await queryClient.cancelQueries({ queryKey: branchesKeys.lists() });

  const previousBranch = queryClient.getQueryData<BranchResponse>(
    branchesKeys.detail(branchId)
  );

  // Save ALL list queries BEFORE mutation
  const previousLists = saveAllListQueries(queryClient);

  // Remove from all list caches optimistically
  queryClient.setQueriesData<BranchListResponse>(
    { queryKey: branchesKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.filter((branch) => branch.id !== branchId),
        meta: {
          ...old.meta,
          total: Math.max(0, old.meta.total - 1)
        }
      };
    }
  );

  // Remove detail cache
  queryClient.removeQueries({ queryKey: branchesKeys.detail(branchId) });

  return { previousBranch, previousLists };
}

export function onErrorBranch(
  queryClient: QueryClient,
  branchId: string | undefined,
  context: BranchOptimisticContext | undefined
): void {
  if (context?.previousBranch && branchId) {
    queryClient.setQueryData(
      branchesKeys.detail(branchId),
      context.previousBranch
    );
  }
  // Restore ALL list caches from the saved Map
  if (context?.previousLists) {
    restoreAllListQueries(queryClient, context.previousLists);
  }
}

export function onSettledBranch(
  queryClient: QueryClient,
  branchId?: string
): void {
  queryClient.invalidateQueries({ queryKey: branchesKeys.all });
  if (branchId) {
    queryClient.invalidateQueries({ queryKey: branchesKeys.detail(branchId) });
  }
}

export async function optimisticUpdateBranch(
  queryClient: QueryClient,
  branchId: string,
  updates: Partial<UpdateBranchRequest>
): Promise<BranchOptimisticContext> {
  return onMutateUpdateBranch(queryClient, branchId, updates);
}

export function rollbackBranch(
  queryClient: QueryClient,
  branchId: string | undefined,
  context: BranchOptimisticContext | undefined
): void {
  onErrorBranch(queryClient, branchId, context);
}
