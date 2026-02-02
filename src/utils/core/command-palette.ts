import type { DeepSearchConfig } from '@/@types/core/command-palette';
import type { TFunction } from 'i18next';

import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';

export function normalizeQuery(value: string): string {
  return value.trim().toLowerCase();
}

export function stripQuery(value: string): string {
  return value.trim();
}

export function resolveKeywords(
  item: CommandPaletteItem,
  t: TFunction
): string[] {
  const baseKeywords = item.keywords ?? [];
  if (!item.keywordsKey) {
    return baseKeywords;
  }

  const translated = t(item.keywordsKey as never, {
    returnObjects: true
  }) as unknown;

  if (Array.isArray(translated)) {
    return [...baseKeywords, ...translated.map(String)];
  }

  if (typeof translated === 'string') {
    return [...baseKeywords, translated];
  }

  return baseKeywords;
}

export function computeItemSearchText(
  item: CommandPaletteItem,
  t: TFunction
): string {
  const label = t(item.labelKey as never);
  const resolvedKeywords = resolveKeywords(item, t);
  return normalizeQuery([label, ...resolvedKeywords].join(' '));
}

interface FilterGroupsParams {
  groups: CommandPaletteGroup[];
  query: string;
  t: TFunction;
}

export function filterGroups(
  params: FilterGroupsParams
): CommandPaletteGroup[] {
  const normalized = normalizeQuery(params.query);
  if (!normalized.length) return params.groups;

  return params.groups
    .map((group) => {
      const items = group.items.filter((item) => {
        const searchText = computeItemSearchText(item, params.t);
        return searchText.includes(normalized);
      });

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
  t: TFunction;
}

export function getDeepSearchItems(
  params: GetDeepSearchItemsParams
): CommandPaletteItem[] {
  const normalized = normalizeQuery(params.query);
  if (!normalized.length) return [];

  const results: CommandPaletteItem[] = [];

  for (const config of params.configs) {
    const parentLabel = params.t(config.parentLabelKey as never);

    for (const item of config.items) {
      const searchText = computeItemSearchText(item, params.t);
      if (searchText.includes(normalized)) {
        const itemLabel = params.t(item.labelKey as never);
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
