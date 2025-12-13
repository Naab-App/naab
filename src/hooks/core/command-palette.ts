import { useEffect, useMemo, useState } from 'react';

import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { COMMAND_PALETTE_GROUPS } from '@/constants/core/command-palette';
import { useCommandPaletteStore } from '@/stores/command-palette';

export type CommandPaletteHook = ReturnType<typeof useCommandPalette>;

function normalizeQuery(value: string) {
  return value.trim().toLowerCase();
}

function computeItemSearchText(
  item: CommandPaletteItem,
  t: (key: string) => string
) {
  const label = t(item.labelKey);
  return normalizeQuery([label, ...item.keywords].join(' '));
}

function filterGroups(params: {
  groups: CommandPaletteGroup[];
  query: string;
  t: (key: string) => string;
}) {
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

export function useCommandPalette() {
  const translation = useTranslation();
  const router = useRouter();

  const close = useCommandPaletteStore((state) => state.close);

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  const groups = useMemo(() => {
    return filterGroups({
      groups: COMMAND_PALETTE_GROUPS,
      query,
      t: (key) => translation.t(key as never)
    });
  }, [query, translation]);

  const flatItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups]
  );

  useEffect(() => {
    if (!flatItems.length) {
      if (selectedId !== undefined) {
        setSelectedId(undefined);
      }
      return;
    }
    const exists = flatItems.some((item) => item.id === selectedId);
    if (!exists) {
      setSelectedId(flatItems[0].id);
    }
  }, [flatItems, selectedId]);

  const hasResults = groups.some((group) => group.items.length > 0);

  const onSelectItem = (item: CommandPaletteItem) => {
    if (!item.to) return;
    close();
    router.navigate({ to: item.to });
  };

  return {
    query,
    setQuery,
    groups,
    hasResults,
    selectedId,
    setSelectedId,
    onSelectItem
  };
}
