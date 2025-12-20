import { useEffect, useMemo, useState } from 'react';

import { useRouter } from '@tanstack/react-router';
import { UserIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { patients as patientsApi } from '@/api/patients';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { COMMAND_PALETTE_GROUPS } from '@/constants/core/command-palette';
import { useDebounce } from '@/hooks/common';
import { useCommandPaletteStore } from '@/stores/command-palette';

export type CommandPaletteHook = ReturnType<typeof useCommandPalette>;

const MIN_SEARCH_LENGTH = 3;
const DEBOUNCE_DELAY = 150;

function normalizeQuery(value: string) {
  return value.trim().toLowerCase();
}

function computeItemSearchText(
  item: CommandPaletteItem,
  t: TFunction
) {
  const label = t(item.labelKey as never);
  const resolvedKeywords = resolveKeywords(item, t);
  return normalizeQuery([label, ...resolvedKeywords].join(' '));
}

function resolveKeywords(item: CommandPaletteItem, t: TFunction): string[] {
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

function filterGroups(params: {
  groups: CommandPaletteGroup[];
  query: string;
  t: TFunction;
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
  const { t } = useTranslation();
  const router = useRouter();

  const close = useCommandPaletteStore((state) => state.close);

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  const debouncedQuery = useDebounce(query, DEBOUNCE_DELAY);
  const shouldSearchPatients = debouncedQuery.trim().length >= MIN_SEARCH_LENGTH;

  const patientsQuery = patientsApi.useGetPatientsSummary(
    { search: debouncedQuery.trim() },
    { enabled: shouldSearchPatients }
  );

  const navigationGroups = useMemo(() => {
    return filterGroups({
      groups: COMMAND_PALETTE_GROUPS,
      query,
      t
    });
  }, [query, t]);

  const patientsGroup = useMemo<CommandPaletteGroup | null>(() => {
    const currentQueryMeetsMinLength = query.trim().length >= MIN_SEARCH_LENGTH;
    if (!currentQueryMeetsMinLength || !patientsQuery.data?.data?.length) {
      return null;
    }

    const patientItems: CommandPaletteItem[] = patientsQuery.data.data.map(
      (patient) => ({
        id: `patient.${patient.id}`,
        labelKey: `${patient.firstName} ${patient.lastName}`,
        icon: UserIcon,
        keywords: [patient.firstName, patient.lastName, patient.customId ?? ''],
        to: `/patients_/${patient.id}`
      })
    );

    return {
      id: 'patients',
      labelKey: 'commandPalette.groups.patients',
      items: patientItems
    };
  }, [query, patientsQuery.data]);

  const groups = useMemo(() => {
    const result = [...navigationGroups];
    if (patientsGroup) {
      result.push(patientsGroup);
    }
    return result;
  }, [navigationGroups, patientsGroup]);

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

  const isWaitingForDebounce =
    query.trim().length >= MIN_SEARCH_LENGTH && query !== debouncedQuery;
  const isFetching = isWaitingForDebounce || patientsQuery.isFetching;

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
    onSelectItem,
    isFetching
  };
}
