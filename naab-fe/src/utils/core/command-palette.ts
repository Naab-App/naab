import type {
  CommandPaletteTranslate,
  FilterGroupsParams,
  GetDeepSearchItemsParams
} from '@/@types/core/utils/command-palette';
import { normalizeSearchText } from '@naab/shared/search-text';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';

export type { CommandPaletteTranslate } from '@/@types/core/utils/command-palette';

export function normalizeQuery(value: string): string {
  return normalizeSearchText(value);
}

export function stripQuery(value: string): string {
  return value.trim();
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map(String)
    : typeof value === 'string'
      ? [value]
      : [];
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

  return translatedKeywords.length
    ? [...baseKeywords, ...translatedKeywords]
    : baseKeywords;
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

export function getDeepSearchItems(
  params: GetDeepSearchItemsParams
): CommandPaletteItem[] {
  const normalized = normalizeQuery(params.query);
  if (!normalized.length) return [];

  return params.configs.flatMap((config) => {
    const parentLabel = String(params.t(config.parentLabelKey));

    return config.items
      .filter((item) => itemMatchesQuery(item, normalized, params.t))
      .map((item) => {
        const itemLabel = String(params.t(item.labelKey));

        return {
          ...item,
          id: `deepSearch.${item.id}`,
          labelKey: `${parentLabel} › ${itemLabel}`,
          keywords: [...(item.keywords ?? []), parentLabel, itemLabel]
        };
      });
  });
}
