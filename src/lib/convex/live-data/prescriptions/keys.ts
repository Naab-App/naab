import type { GetPrescriptionsFilters } from '../common/api-types';

function normalizeFilters(
  filters?: GetPrescriptionsFilters
): GetPrescriptionsFilters | undefined {
  if (!filters) {
    return undefined;
  }
  if (!filters.patientId) {
    return undefined;
  }

  return { patientId: filters.patientId };
}

export const keys = {
  all: ['prescriptions'] as const,
  lists: () => [...keys.all, 'list'] as const,
  list: (filters?: GetPrescriptionsFilters) =>
    [...keys.lists(), normalizeFilters(filters)] as const,
  details: () => [...keys.all, 'detail'] as const,
  detail: (prescriptionId: string) =>
    [...keys.details(), prescriptionId] as const,
  create: ['prescriptions', 'create'] as const,
  update: ['prescriptions', 'update'] as const,
  delete: ['prescriptions', 'delete'] as const
};

export const prescriptionsKeys = keys;
