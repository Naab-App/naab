import type { PrescriptionListFilters } from './types';

function normalizeFilters(
  filters?: PrescriptionListFilters
): PrescriptionListFilters | undefined {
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
    ? (normalized as PrescriptionListFilters)
    : undefined;
}

export const keys = {
  all: ['prescriptions'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (filters?: PrescriptionListFilters) =>
    [...keys.lists(), normalizeFilters(filters)] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (prescriptionId: string) =>
    [...keys.details(), prescriptionId] as const,

  create: ['prescriptions', 'create'] as const,
  update: ['prescriptions', 'update'] as const,
  delete: ['prescriptions', 'delete'] as const
};

export const prescriptionsKeys = keys;
