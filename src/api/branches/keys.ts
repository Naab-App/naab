import type { GetBranchesQueryParams } from './types';

export const branchesKeys = {
  all: ['branches'] as const,
  lists: () => [...branchesKeys.all, 'list'] as const,
  list: (params?: GetBranchesQueryParams) =>
    [...branchesKeys.lists(), params] as const,
  details: () => [...branchesKeys.all, 'detail'] as const,
  detail: (branchId: string) => [...branchesKeys.details(), branchId] as const,
  create: ['branches', 'create'] as const,
  update: ['branches', 'update'] as const,
  delete: ['branches', 'delete'] as const
};


