import type { GetBranchesQueryParams } from './types';

export const keys = {
  all: ['branches'] as const,
  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetBranchesQueryParams) =>
    [...keys.lists(), params] as const,
  details: () => [...keys.all, 'detail'] as const,
  detail: (branchId: string) => [...keys.details(), branchId] as const,
  create: ['branches', 'create'] as const,
  update: ['branches', 'update'] as const,
  delete: ['branches', 'delete'] as const
};

export const branchesKeys = keys;
