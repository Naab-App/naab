import type { GetTreatmentPlansQueryParams } from './types';

export const keys = {
  all: ['treatment-plans'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (params?: GetTreatmentPlansQueryParams) =>
    [...keys.lists(), params] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (treatmentPlanId: string) =>
    [...keys.details(), treatmentPlanId] as const,

  create: ['treatment-plans', 'create'] as const,
  update: ['treatment-plans', 'update'] as const,
  delete: ['treatment-plans', 'delete'] as const,

  addProcedure: ['treatment-plans', 'procedures', 'add'] as const,
  updateProcedure: ['treatment-plans', 'procedures', 'update'] as const,
  deleteProcedure: ['treatment-plans', 'procedures', 'delete'] as const,

  procedureStockItems: (treatmentPlanId: string, procedureId: string) =>
    [
      ...keys.all,
      'detail',
      treatmentPlanId,
      'procedures',
      procedureId,
      'stock-items'
    ] as const,
  assignProcedureStock: ['treatment-plans', 'procedures', 'stock-items', 'assign'] as const,
  removeProcedureStock: ['treatment-plans', 'procedures', 'stock-items', 'remove'] as const
};

export const treatmentPlansKeys = keys;
