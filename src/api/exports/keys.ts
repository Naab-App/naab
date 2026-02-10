import type { GetExportJobsQueryParams } from './types';

export const keys = {
  all: ['exports'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetExportJobsQueryParams) =>
    [...keys.lists(), params] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (exportId: string) => [...keys.details(), exportId] as const,

  create: ['exports', 'create'] as const,
  cancel: ['exports', 'cancel'] as const
};

export const exportsKeys = keys;
