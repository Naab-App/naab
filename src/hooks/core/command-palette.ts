import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  IdentificationBadgeIcon,
  StethoscopeIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { clinics as clinicsApi } from '@/api/clinics';
import { dentists as dentistsApi } from '@/api/dentists';
import { patients as patientsApi } from '@/api/patients';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { COMMAND_PALETTE_GROUPS } from '@/constants/core/command-palette';
import { useDebounce } from '@/hooks/common';
import { useDialogsStore } from '@/stores/dialogs';

export type CommandPaletteHook = ReturnType<typeof useCommandPalette>;

const MIN_SEARCH_LENGTH = 3;
const DEBOUNCE_DELAY = 150;

function normalizeQuery(value: string) {
  return value.trim().toLowerCase();
}

function computeItemSearchText(item: CommandPaletteItem, t: TFunction) {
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

  const closeDialog = useDialogsStore((state) => state.close);
  const close = useCallback(() => closeDialog('commandPalette'), [closeDialog]);

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  const debouncedQuery = useDebounce(query, DEBOUNCE_DELAY);
  const trimmedQuery = debouncedQuery.trim();
  const shouldSearch = trimmedQuery.length >= MIN_SEARCH_LENGTH;

  const patientsInfiniteQuery = patientsApi.useInfinitePatientsSummary(
    trimmedQuery
  );

  const dentistsInfiniteQuery = dentistsApi.useInfiniteDentistsSummary(
    trimmedQuery
  );

  const staffQuery = clinicsApi.useListClinicStaff({
    enabled: shouldSearch
  });

  const navigationGroups = useMemo(() => {
    return filterGroups({
      groups: COMMAND_PALETTE_GROUPS,
      query,
      t
    });
  }, [query, t]);

  const patientsGroup = useMemo<CommandPaletteGroup | null>(() => {
    const currentQueryMeetsMinLength = query.trim().length >= MIN_SEARCH_LENGTH;
    const patientsData = patientsInfiniteQuery.data?.pages.flatMap(
      (page) => page.data
    );

    if (!currentQueryMeetsMinLength || !patientsData?.length) {
      return null;
    }

    const patientItems: CommandPaletteItem[] = patientsData.map((patient) => ({
      id: `patient.${patient.id}`,
      labelKey: `${patient.firstName} ${patient.lastName}`,
      icon: UserIcon,
      keywords: [patient.firstName, patient.lastName, patient.customId ?? ''],
      to: `/patients_/${patient.id}`
    }));

    return {
      id: 'patients',
      labelKey: 'commandPalette.groups.patients',
      items: patientItems
    };
  }, [query, patientsInfiniteQuery.data]);

  const dentistsGroup = useMemo<CommandPaletteGroup | null>(() => {
    const currentQueryMeetsMinLength = query.trim().length >= MIN_SEARCH_LENGTH;
    const dentistsData = dentistsInfiniteQuery.data?.pages.flatMap(
      (page) => page.data
    );

    if (!currentQueryMeetsMinLength || !dentistsData?.length) {
      return null;
    }

    const dentistItems: CommandPaletteItem[] = dentistsData.map((dentist) => ({
      id: `dentist.${dentist.id}`,
      labelKey: dentist.name,
      icon: StethoscopeIcon,
      keywords: [dentist.name],
      to: `/dentists/${dentist.id}`
    }));

    return {
      id: 'dentists',
      labelKey: 'commandPalette.groups.dentists',
      items: dentistItems
    };
  }, [query, dentistsInfiniteQuery.data]);

  const staffGroup = useMemo<CommandPaletteGroup | null>(() => {
    const currentQueryMeetsMinLength = query.trim().length >= MIN_SEARCH_LENGTH;
    const members = staffQuery.data?.members;

    if (!currentQueryMeetsMinLength || !members?.length) {
      return null;
    }

    const normalized = normalizeQuery(query);

    const filteredMembers = members.filter((member) => {
      const searchText = normalizeQuery(
        [member.user.name, member.user.email, member.role].join(' ')
      );
      return searchText.includes(normalized);
    });

    if (!filteredMembers.length) {
      return null;
    }

    const staffItems: CommandPaletteItem[] = filteredMembers.map((member) => ({
      id: `staff.${member.id}`,
      labelKey: member.user.name,
      icon: IdentificationBadgeIcon,
      keywords: [member.user.name, member.user.email, member.role],
      to: `/staff?memberId=${member.id}`
    }));

    return {
      id: 'staff',
      labelKey: 'commandPalette.groups.staff',
      items: staffItems
    };
  }, [query, staffQuery.data]);

  const groups = useMemo(() => {
    const result = [...navigationGroups];
    if (patientsGroup) {
      result.push(patientsGroup);
    }
    if (dentistsGroup) {
      result.push(dentistsGroup);
    }
    if (staffGroup) {
      result.push(staffGroup);
    }
    return result;
  }, [navigationGroups, patientsGroup, dentistsGroup, staffGroup]);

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

  const isFetching =
    isWaitingForDebounce ||
    patientsInfiniteQuery.isFetching ||
    dentistsInfiniteQuery.isFetching ||
    staffQuery.isFetching;

  const isFetchingNextPage =
    patientsInfiniteQuery.isFetchingNextPage ||
    dentistsInfiniteQuery.isFetchingNextPage;

  const hasNextPage =
    patientsInfiniteQuery.hasNextPage || dentistsInfiniteQuery.hasNextPage;

  const fetchNextPage = useCallback(() => {
    if (patientsInfiniteQuery.hasNextPage && !patientsInfiniteQuery.isFetchingNextPage) {
      patientsInfiniteQuery.fetchNextPage();
    }
    if (dentistsInfiniteQuery.hasNextPage && !dentistsInfiniteQuery.isFetchingNextPage) {
      dentistsInfiniteQuery.fetchNextPage();
    }
  }, [patientsInfiniteQuery, dentistsInfiniteQuery]);

  const onSelectItem = (item: CommandPaletteItem) => {
    if (!item.to) return;
    close();
    router.navigate({ to: item.to });
  };

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'Escape') {
        close();
      }
    },
    [close]
  );

  return {
    query,
    setQuery,
    groups,
    hasResults,
    selectedId,
    setSelectedId,
    onSelectItem,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    onKeyDown,
    canGoBack: false,
    canOpenSubLevel: false,
    drillInKey: 'ArrowRight' as const,
    backKey: 'ArrowLeft' as const,
    breadcrumb: null as string | null
  };
}
