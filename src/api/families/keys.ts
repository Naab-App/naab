import type { GetFamiliesQueryParams } from './types';

export const keys = {
  all: ['families'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetFamiliesQueryParams) =>
    [...keys.lists(), params] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (familyId: string) =>
    [...keys.details(), familyId] as const,

  create: ['families', 'create'] as const,
  update: ['families', 'update'] as const,
  delete: ['families', 'delete'] as const,
  manageMembers: ['families', 'manageMembers'] as const
};

export const familiesKeys = keys;
