import type {
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams
} from './types';

export const keys = {
  all: ['dentists'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetDentistsQueryParams) =>
    [...keys.lists(), params] as const,

  summaries: () => [...keys.all, 'summary'] as const,
  summary: (params?: GetDentistsSummaryQueryParams) =>
    [...keys.summaries(), params] as const,

  infiniteSummaries: () => [...keys.all, 'infinite-summary'] as const,
  infiniteSummary: (search?: string) =>
    [...keys.infiniteSummaries(), { search }] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (dentistId: string) =>
    [...keys.details(), dentistId] as const,

  schedules: () => [...keys.all, 'schedule'] as const,
  schedule: (dentistId: string, params?: GetDentistScheduleQueryParams) =>
    [...keys.schedules(), dentistId, params] as const,

  create: ['dentists', 'create'] as const,
  update: ['dentists', 'update'] as const,
  delete: ['dentists', 'delete'] as const,
  restore: ['dentists', 'restore'] as const,

  eligibleMembers: () => [...keys.all, 'eligible-members'] as const,
  promote: ['dentists', 'promote'] as const
};

export const dentistsKeys = keys;
