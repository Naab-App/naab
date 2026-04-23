import type { GetTreatmentPlansQueryParams } from '../common/api-types';

function normalizeFilters(
  filters?: GetTreatmentPlansQueryParams
): GetTreatmentPlansQueryParams | undefined {
  if (!filters) return undefined;

  const normalized: Record<string, unknown> = {};
  const entries = Object.entries(filters).sort(([a], [b]) =>
    a.localeCompare(b)
  );

  for (const [key, value] of entries) {
    if (value !== undefined && value !== null && value !== '') {
      normalized[key] = value;
    }
  }

  return Object.keys(normalized).length > 0
    ? (normalized as GetTreatmentPlansQueryParams)
    : undefined;
}

export const keys = {
  all: ['treatment-plans'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (filters?: GetTreatmentPlansQueryParams) =>
    [...keys.lists(), normalizeFilters(filters)] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (treatmentPlanId: string) =>
    [...keys.details(), treatmentPlanId] as const,

  create: ['treatment-plans', 'create'] as const,
  update: ['treatment-plans', 'update'] as const,
  delete: ['treatment-plans', 'delete'] as const
};

export const treatmentPlansKeys = keys;
