import type { DeepSearchConfig } from '@/@types/core/command-palette';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';

export interface CommandPaletteTranslate {
  (key: string, options?: Record<string, unknown>): unknown;
}

export function normalizeQuery(value: string): string {
  return value.trim().toLowerCase();
}

export function stripQuery(value: string): string {
  return value.trim();
}

function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String);
  }

  if (typeof value === 'string') {
    return [value];
  }

  return [];
}

export function resolveKeywords(
  item: CommandPaletteItem,
  t: CommandPaletteTranslate
): string[] {
  const baseKeywords = item.keywords ?? [];
  if (!item.keywordsKey) {
    return baseKeywords;
  }

  const translated = t(item.keywordsKey as never, {
    returnObjects: true
  }) as unknown;
  const translatedKeywords = toStringArray(translated);
  if (translatedKeywords.length === 0) {
    return baseKeywords;
  }

  return [...baseKeywords, ...translatedKeywords];
}

export function computeItemSearchText(
  item: CommandPaletteItem,
  t: CommandPaletteTranslate
): string {
  const label = String(t(item.labelKey));
  const resolvedKeywords = resolveKeywords(item, t);

  return normalizeQuery([label, ...resolvedKeywords].join(' '));
}

function itemMatchesQuery(
  item: CommandPaletteItem,
  normalizedQuery: string,
  t: CommandPaletteTranslate
): boolean {
  const searchText = computeItemSearchText(item, t);

  return searchText.includes(normalizedQuery);
}

interface FilterGroupsParams {
  groups: CommandPaletteGroup[];
  query: string;
  t: CommandPaletteTranslate;
}

export function filterGroups(
  params: FilterGroupsParams
): CommandPaletteGroup[] {
  const normalized = normalizeQuery(params.query);
  if (!normalized.length) return params.groups;

  return params.groups
    .map((group) => {
      const items = group.items.filter((item) =>
        itemMatchesQuery(item, normalized, params.t)
      );

      return {
        ...group,
        items
      };
    })
    .filter((group) => group.items.length > 0);
}

interface GetDeepSearchItemsParams {
  configs: DeepSearchConfig[];
  query: string;
  t: CommandPaletteTranslate;
}

export function getDeepSearchItems(
  params: GetDeepSearchItemsParams
): CommandPaletteItem[] {
  const normalized = normalizeQuery(params.query);
  if (!normalized.length) return [];

  const results: CommandPaletteItem[] = [];

  for (const config of params.configs) {
    const parentLabel = String(params.t(config.parentLabelKey));

    for (const item of config.items) {
      if (itemMatchesQuery(item, normalized, params.t)) {
        const itemLabel = String(params.t(item.labelKey));
        results.push({
          ...item,
          id: `deepSearch.${item.id}`,
          labelKey: `${parentLabel} › ${itemLabel}`,
          keywords: [...(item.keywords ?? []), parentLabel, itemLabel]
        });
      }
    }
  }

  return results;
}
