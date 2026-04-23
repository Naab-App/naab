import type {
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams
} from '../common/api-types';

export const keys = {
  all: ['treatments'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetTreatmentsQueryParams) =>
    [...keys.lists(), params] as const,

  summaries: () => [...keys.all, 'summary'] as const,
  summary: (params?: GetTreatmentsSummaryQueryParams) =>
    [...keys.summaries(), params] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (treatmentId: string) => [...keys.details(), treatmentId] as const,

  create: ['treatments', 'create'] as const,
  update: ['treatments', 'update'] as const
};

export const treatmentsKeys = keys;
