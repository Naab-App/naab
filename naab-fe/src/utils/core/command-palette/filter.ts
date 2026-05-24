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

export function normalizeQuery(value: string): string {
  return normalizeSearchText(value);
}

export function stripQuery(value: string): string {
  return value.trim();
}

function keywordsFromTranslation(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String);
  }
  if (typeof value === 'string') {
    return [value];
  }

  return [];
}

function resolveKeywords(
  item: CommandPaletteItem,
  t: CommandPaletteTranslate
): string[] {
  const base = item.keywords ?? [];
  if (!item.keywordsKey) {
    return base;
  }

  const translated = keywordsFromTranslation(
    t(item.keywordsKey, { returnObjects: true })
  );
  if (translated.length === 0) {
    return base;
  }

  return [...base, ...translated];
}

function itemSearchText(
  item: CommandPaletteItem,
  t: CommandPaletteTranslate
): string {
  const label = String(t(item.labelKey));

  return normalizeQuery([label, ...resolveKeywords(item, t)].join(' '));
}

function itemMatchesQuery(
  item: CommandPaletteItem,
  normalizedQuery: string,
  t: CommandPaletteTranslate
): boolean {
  return itemSearchText(item, t).includes(normalizedQuery);
}

function activeNormalizedQuery(query: string): string | null {
  const normalized = normalizeQuery(query);

  return normalized.length > 0 ? normalized : null;
}

export function filterGroups(
  params: FilterGroupsParams
): CommandPaletteGroup[] {
  const normalized = activeNormalizedQuery(params.query);
  if (normalized === null) {
    return params.groups;
  }

  return params.groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        itemMatchesQuery(item, normalized, params.t)
      )
    }))
    .filter((group) => group.items.length > 0);
}

export function getDeepSearchItems(
  params: GetDeepSearchItemsParams
): CommandPaletteItem[] {
  const normalized = activeNormalizedQuery(params.query);
  if (normalized === null) {
    return [];
  }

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
