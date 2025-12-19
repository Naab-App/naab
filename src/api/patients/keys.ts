import type {
  GetPatientsQueryParams,
  GetPatientsSummaryQueryParams
} from './types';

export const patientsKeys = {
  all: ['patients'] as const,

  lists: () => [...patientsKeys.all, 'list'] as const,
  list: (params?: GetPatientsQueryParams) => [...patientsKeys.lists(), params] as const,

  summaries: () => [...patientsKeys.all, 'summary'] as const,
  summary: (params?: GetPatientsSummaryQueryParams) =>
    [...patientsKeys.summaries(), params] as const,

  details: () => [...patientsKeys.all, 'detail'] as const,
  detail: (patientId: string) => [...patientsKeys.details(), patientId] as const,

  create: ['patients', 'create'] as const,
  update: ['patients', 'update'] as const,
  delete: ['patients', 'delete'] as const
};


