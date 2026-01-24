import type { GetTreatmentPlansQueryParams } from './types';

export const treatmentPlansKeys = {
  all: ['treatment-plans'] as const,

  lists: () => [...treatmentPlansKeys.all, 'list'] as const,
  list: (params?: GetTreatmentPlansQueryParams) =>
    [...treatmentPlansKeys.lists(), params] as const,

  details: () => [...treatmentPlansKeys.all, 'detail'] as const,
  detail: (treatmentPlanId: string) =>
    [...treatmentPlansKeys.details(), treatmentPlanId] as const,

  create: ['treatment-plans', 'create'] as const,
  update: ['treatment-plans', 'update'] as const,
  delete: ['treatment-plans', 'delete'] as const,

  addProcedure: ['treatment-plans', 'procedures', 'add'] as const,
  updateProcedure: ['treatment-plans', 'procedures', 'update'] as const,
  deleteProcedure: ['treatment-plans', 'procedures', 'delete'] as const
};


