import type { FilterGroup } from '@/@types/common/advanced-filters';

export interface SavedAdvancedFilterData {
  root?: FilterGroup;
  context?: Record<string, unknown>;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function resolveSavedFilterData(
  value: unknown
): SavedAdvancedFilterData {
  if (!isRecord(value)) {
    return {};
  }

  return {
    root: value.root as FilterGroup | undefined,
    context: isRecord(value.context) ? value.context : undefined
  };
}
