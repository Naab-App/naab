import type {
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams
} from './types';

export const dentistsKeys = {
  all: ['dentists'] as const,

  lists: () => [...dentistsKeys.all, 'list'] as const,
  list: (params?: GetDentistsQueryParams) =>
    [...dentistsKeys.lists(), params] as const,

  summaries: () => [...dentistsKeys.all, 'summary'] as const,
  summary: (params?: GetDentistsSummaryQueryParams) =>
    [...dentistsKeys.summaries(), params] as const,

  infiniteSummaries: () => [...dentistsKeys.all, 'infinite-summary'] as const,
  infiniteSummary: (search?: string) =>
    [...dentistsKeys.infiniteSummaries(), { search }] as const,

  details: () => [...dentistsKeys.all, 'detail'] as const,
  detail: (dentistId: string) =>
    [...dentistsKeys.details(), dentistId] as const,

  schedules: () => [...dentistsKeys.all, 'schedule'] as const,
  schedule: (dentistId: string, params?: GetDentistScheduleQueryParams) =>
    [...dentistsKeys.schedules(), dentistId, params] as const,

  create: ['dentists', 'create'] as const,
  update: ['dentists', 'update'] as const,
  delete: ['dentists', 'delete'] as const,

  eligibleMembers: () => [...dentistsKeys.all, 'eligible-members'] as const,
  promote: ['dentists', 'promote'] as const
};
