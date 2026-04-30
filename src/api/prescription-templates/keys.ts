import type { PrescriptionTemplateListFilters } from './types';

function normalizeFilters(
  filters?: PrescriptionTemplateListFilters
): PrescriptionTemplateListFilters | undefined {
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
    ? (normalized as PrescriptionTemplateListFilters)
    : undefined;
}

export const keys = {
  all: ['prescription-templates'] as const,

  lists: () => [...keys.all, 'list'] as const,
  list: (filters?: PrescriptionTemplateListFilters) =>
    [...keys.lists(), normalizeFilters(filters)] as const,

  details: () => [...keys.all, 'detail'] as const,
  detail: (templateId: string) => [...keys.details(), templateId] as const,

  create: ['prescription-templates', 'create'] as const,
  update: ['prescription-templates', 'update'] as const,
  delete: ['prescription-templates', 'delete'] as const
};

export const prescriptionTemplateKeys = keys;
