import type { ExpenseQueryParams } from '../common/api-types';

export const keys = {
  all: ['expenses'] as const,
  lists: () => [...keys.all, 'list'] as const,
  list: (params?: ExpenseQueryParams) => [...keys.lists(), params] as const,
  details: () => [...keys.all, 'detail'] as const,
  detail: (id: string) => [...keys.details(), id] as const,

  create: ['expenses', 'create'] as const,
  delete: ['expenses', 'delete'] as const
};

export const expenseKeys = keys;
