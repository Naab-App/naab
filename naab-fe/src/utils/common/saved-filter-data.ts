import type { FilterGroup } from '@/@types/common/advanced-filters';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function resolveSavedFilterData(value: unknown): {
  root?: FilterGroup;
  context?: Record<string, unknown>;
} {
  if (!isRecord(value)) return {};

  return {
    root: value.root as FilterGroup | undefined,
    context: isRecord(value.context) ? value.context : undefined
  };
}
