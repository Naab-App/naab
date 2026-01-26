import {
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import type { SettingsTab } from '@/@types/pages/_app/settings';
import {
  type DentistSummaryListResponse,
  dentistsKeys,
  getDentistsSummaryFn
} from '@/api/dentists';
import {
  type PatientSummaryListResponse,
  getPatientsSummaryFn,
  patientsKeys
} from '@/api/patients';
import {
  ArrowDownIcon,
  CalendarCheckIcon,
  CalendarIcon,
  ChartLineUpIcon,
  GearIcon,
  StethoscopeIcon,
  UserIcon
} from '@phosphor-icons/react';
import type { InfiniteData } from '@tanstack/query-core';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { COMMAND_PALETTE_GROUPS } from '@/constants/core/command-palette';
import { getRoutePermission } from '@/constants/core/route-permissions';
import { useDebounce, usePermissions } from '@/hooks/common';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import { useCommandPaletteStore } from '@/stores/command-palette';

export type CommandPaletteHook = ReturnType<typeof useCommandPalette>;

type SalesTab = 'all' | 'pending' | 'partial' | 'paid' | 'overdue';

type CommandPaletteLevelType =
  | 'root'
  | 'patients'
  | 'patientTabs'
  | 'dentists'
  | 'dentistActions'
  | 'settings'
  | 'sales';

interface CommandPaletteLevelBase {
  type: CommandPaletteLevelType;
  query: string;
  selectedId?: string;
}

interface CommandPaletteRootLevel extends CommandPaletteLevelBase {
  type: 'root';
}

interface CommandPalettePatientsLevel extends CommandPaletteLevelBase {
  type: 'patients';
}

interface CommandPalettePatientTabsLevel extends CommandPaletteLevelBase {
  type: 'patientTabs';
  patientId: string;
  patientName: string;
}

interface CommandPaletteDentistsLevel extends CommandPaletteLevelBase {
  type: 'dentists';
}

interface CommandPaletteDentistActionsLevel extends CommandPaletteLevelBase {
  type: 'dentistActions';
  dentistId: string;
  dentistName: string;
}

interface CommandPaletteSettingsLevel extends CommandPaletteLevelBase {
  type: 'settings';
}

interface CommandPaletteSalesLevel extends CommandPaletteLevelBase {
  type: 'sales';
}

type CommandPaletteLevelState =
  | CommandPaletteRootLevel
  | CommandPalettePatientsLevel
  | CommandPalettePatientTabsLevel
  | CommandPaletteDentistsLevel
  | CommandPaletteDentistActionsLevel
  | CommandPaletteSettingsLevel
  | CommandPaletteSalesLevel;

const ROOT_LEVEL: CommandPaletteRootLevel = {
  type: 'root',
  query: '',
  selectedId: undefined
};

const DEBOUNCE_DELAY = 150;
const SUMMARY_LIST_LIMIT = 100;
const STALE_TIME = 1000 * 60 * 5;

// Routes that support deep search (search through sub-items at root level)
// Add new routes here to enable deep search for them
type DeepSearchRoute = 'settings' | 'sales';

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

interface DeepSearchConfig {
  route: DeepSearchRoute;
  parentLabelKey: string;
  items: CommandPaletteItem[];
}

function getDeepSearchItems(params: {
  configs: DeepSearchConfig[];
  query: string;
  t: TFunction;
}): CommandPaletteItem[] {
  const normalized = normalizeQuery(params.query);
  if (!normalized.length) return [];

  const results: CommandPaletteItem[] = [];

  for (const config of params.configs) {
    const parentLabel = params.t(config.parentLabelKey as never);

    for (const item of config.items) {
      const searchText = computeItemSearchText(item, params.t);
      if (searchText.includes(normalized)) {
        // Create a new item with breadcrumb-style label
        const itemLabel = params.t(item.labelKey as never);
        results.push({
          ...item,
          id: `deepSearch.${item.id}`,
          labelKey: `${parentLabel} › ${itemLabel}`,
          // Mark this as a deep search result so we know to use the labelKey directly
          keywords: [...(item.keywords ?? []), parentLabel, itemLabel]
        });
      }
    }
  }

  return results;
}

function stripQuery(value: string) {
  return value.trim();
}

export function useCommandPalette() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hasPermission, role } = usePermissions();
  const isDentist = role === 'dentist';

  const close = useCommandPaletteStore((state) => state.close);
  const isOpen = useCommandPaletteStore((state) => state.isOpen);

  const [levelStack, setLevelStack] = useState<CommandPaletteLevelState[]>([
    ROOT_LEVEL
  ]);
  const prevIsOpenRef = useRef(isOpen);

  const currentLevel = levelStack[levelStack.length - 1] ?? ROOT_LEVEL;

  // Reset level stack when dialog opens (not closes)
  // Using ref comparison to avoid cascading renders
  if (isOpen && !prevIsOpenRef.current) {
    // Dialog just opened - reset the stack synchronously during render
    // This avoids the setState-in-effect issue
    if (levelStack.length !== 1 || levelStack[0] !== ROOT_LEVEL) {
      setLevelStack([ROOT_LEVEL]);
    }
  }
  prevIsOpenRef.current = isOpen;

  const updateCurrentLevel = useCallback(
    (
      updater: (level: CommandPaletteLevelState) => CommandPaletteLevelState
    ) => {
      setLevelStack((prev) => {
        const existing = prev.length ? prev : [ROOT_LEVEL];
        const current = existing[existing.length - 1] ?? ROOT_LEVEL;
        const next = updater(current);
        return [...existing.slice(0, -1), next];
      });
    },
    []
  );

  const setQuery = useCallback(
    (value: string) => {
      updateCurrentLevel((level) => ({ ...level, query: value }));
    },
    [updateCurrentLevel]
  );

  const setSelectedId = useCallback(
    (value: string | undefined) => {
      updateCurrentLevel((level) => ({ ...level, selectedId: value }));
    },
    [updateCurrentLevel]
  );

  const pushLevel = useCallback((next: CommandPaletteLevelState) => {
    setLevelStack((prev) => [...prev, next]);
  }, []);

  const goBack = useCallback(() => {
    setLevelStack((prev) => {
      if (prev.length <= 1) return prev.length ? prev : [ROOT_LEVEL];
      return prev.slice(0, -1);
    });
  }, []);

  const canGoBack = levelStack.length > 1;

  const openPatientsLevel = useCallback(() => {
    pushLevel({ type: 'patients', query: '', selectedId: undefined });
  }, [pushLevel]);

  const openDentistsLevel = useCallback(() => {
    pushLevel({ type: 'dentists', query: '', selectedId: undefined });
  }, [pushLevel]);

  const openSettingsLevel = useCallback(() => {
    pushLevel({ type: 'settings', query: '', selectedId: undefined });
  }, [pushLevel]);

  const openSalesLevel = useCallback(() => {
    pushLevel({ type: 'sales', query: '', selectedId: undefined });
  }, [pushLevel]);

  const openPatientTabsLevel = useCallback(
    (params: { patientId: string; patientName: string }) => {
      pushLevel({
        type: 'patientTabs',
        patientId: params.patientId,
        patientName: params.patientName,
        query: '',
        selectedId: undefined
      });
    },
    [pushLevel]
  );

  const openDentistActionsLevel = useCallback(
    (params: { dentistId: string; dentistName: string }) => {
      pushLevel({
        type: 'dentistActions',
        dentistId: params.dentistId,
        dentistName: params.dentistName,
        query: '',
        selectedId: undefined
      });
    },
    [pushLevel]
  );

  const patientsSearchValue =
    currentLevel.type === 'patients' ? stripQuery(currentLevel.query) : '';
  const debouncedPatientsSearch = useDebounce(
    patientsSearchValue,
    DEBOUNCE_DELAY
  );

  const dentistsSearchValue =
    currentLevel.type === 'dentists' ? stripQuery(currentLevel.query) : '';
  const debouncedDentistsSearch = useDebounce(
    dentistsSearchValue,
    DEBOUNCE_DELAY
  );

  const rootSearchValue =
    currentLevel.type === 'root' ? stripQuery(currentLevel.query) : '';
  const debouncedRootSearch = useDebounce(rootSearchValue, DEBOUNCE_DELAY);
  const shouldGlobalSearch = debouncedRootSearch.length >= 2;
  const canShowGlobalSearch = rootSearchValue.length >= 2 && shouldGlobalSearch;

  const patientsSearchQuery =
    currentLevel.type === 'patients'
      ? debouncedPatientsSearch.length
        ? debouncedPatientsSearch
        : undefined
      : shouldGlobalSearch
        ? debouncedRootSearch
        : undefined;

  const patientsSummaryQueryKey = patientsKeys.summary({
    search: patientsSearchQuery,
    limit: SUMMARY_LIST_LIMIT
  });

  const patientsSummaryQuery = useInfiniteQuery<
    PatientSummaryListResponse,
    Error,
    InfiniteData<PatientSummaryListResponse, number>,
    typeof patientsSummaryQueryKey,
    number
  >({
    queryKey: patientsSummaryQueryKey,
    enabled: currentLevel.type === 'root' || currentLevel.type === 'patients',
    placeholderData: (previousData) => previousData,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      return getPatientsSummaryFn({
        page: pageParam,
        limit: SUMMARY_LIST_LIMIT,
        search: patientsSearchQuery
      });
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.meta.hasNextPage) {
        return undefined;
      }
      return lastPage.meta.page + 1;
    },
    staleTime: STALE_TIME
  });

  const dentistsSearchQuery =
    currentLevel.type === 'dentists'
      ? debouncedDentistsSearch.length
        ? debouncedDentistsSearch
        : undefined
      : shouldGlobalSearch
        ? debouncedRootSearch
        : undefined;

  const dentistsSummaryQueryKey = dentistsKeys.summary({
    search: dentistsSearchQuery,
    limit: SUMMARY_LIST_LIMIT
  });

  const dentistsSummaryQuery = useInfiniteQuery<
    DentistSummaryListResponse,
    Error,
    InfiniteData<DentistSummaryListResponse, number>,
    typeof dentistsSummaryQueryKey,
    number
  >({
    queryKey: dentistsSummaryQueryKey,
    enabled: currentLevel.type === 'root' || currentLevel.type === 'dentists',
    placeholderData: (previousData) => previousData,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      return getDentistsSummaryFn({
        page: pageParam,
        limit: SUMMARY_LIST_LIMIT,
        search: dentistsSearchQuery
      });
    },
    getNextPageParam: (lastPage) => {
      if (!lastPage.meta.hasNextPage) {
        return undefined;
      }
      return lastPage.meta.page + 1;
    },
    staleTime: STALE_TIME
  });

  const isPatientsWaitingForDebounce =
    currentLevel.type === 'patients' &&
    patientsSearchValue.length > 0 &&
    patientsSearchValue !== debouncedPatientsSearch;

  const isDentistsWaitingForDebounce =
    currentLevel.type === 'dentists' &&
    dentistsSearchValue.length > 0 &&
    dentistsSearchValue !== debouncedDentistsSearch;

  const isGlobalSearchWaitingForDebounce =
    currentLevel.type === 'root' &&
    rootSearchValue.length >= 2 &&
    rootSearchValue !== debouncedRootSearch;

  const isFetching =
    (currentLevel.type === 'patients' &&
      (isPatientsWaitingForDebounce || patientsSummaryQuery.isFetching)) ||
    (currentLevel.type === 'dentists' &&
      (isDentistsWaitingForDebounce || dentistsSummaryQuery.isFetching)) ||
    (currentLevel.type === 'root' &&
      rootSearchValue.length >= 2 &&
      (isGlobalSearchWaitingForDebounce ||
        patientsSummaryQuery.isFetching ||
        dentistsSummaryQuery.isFetching));

  const patientsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'patients') {
      return [];
    }

    const patients =
      patientsSummaryQuery.data?.pages.flatMap((page) => page.data) ?? [];
    const baseItems: CommandPaletteItem[] = patients.map((patient) => {
      const name = `${patient.firstName} ${patient.lastName}`.trim();
      const patientName = name.length
        ? name
        : String(patient.customId ?? patient.id);

      return {
        id: `patient.${patient.id}`,
        labelKey: patientName,
        icon: UserIcon,
        keywords: [patient.firstName, patient.lastName, patient.customId ?? ''],
        onSelect: () => {
          router.navigate({
            to: '/patients/$patientId',
            params: { patientId: patient.id }
          });
        },
        onOpenSubLevel: () => {
          openPatientTabsLevel({
            patientId: patient.id,
            patientName
          });
        }
      };
    });

    if (!patientsSummaryQuery.hasNextPage) {
      return baseItems;
    }

    const loadMoreItem: CommandPaletteItem = {
      id: 'patients.loadMore',
      labelKey: 'commandPalette.items.loadMore',
      icon: ArrowDownIcon,
      closeOnSelect: false,
      onSelect: () => {
        if (patientsSummaryQuery.isFetchingNextPage) {
          return;
        }
        if (!patientsSummaryQuery.hasNextPage) {
          return;
        }
        void patientsSummaryQuery.fetchNextPage();
      }
    };

    return [...baseItems, loadMoreItem];
  }, [currentLevel.type, openPatientTabsLevel, patientsSummaryQuery, router]);

  const dentistsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'dentists') {
      return [];
    }

    const dentists =
      dentistsSummaryQuery.data?.pages.flatMap((page) => page.data) ?? [];
    const baseItems: CommandPaletteItem[] = dentists.map((dentist) => {
      const dentistName = dentist.user.name;

      return {
        id: `dentist.${dentist.id}`,
        labelKey: dentistName,
        icon: StethoscopeIcon,
        keywords: [dentist.user.name, dentist.specialization ?? ''].filter(
          Boolean
        ),
        onSelect: () => {
          router.navigate({
            to: '/reservations',
            search: (prev) => ({ ...prev, dentistId: dentist.id })
          });
        },
        onOpenSubLevel: () => {
          openDentistActionsLevel({
            dentistId: dentist.id,
            dentistName
          });
        }
      };
    });

    if (!dentistsSummaryQuery.hasNextPage) {
      return baseItems;
    }

    const loadMoreItem: CommandPaletteItem = {
      id: 'dentists.loadMore',
      labelKey: 'commandPalette.items.loadMore',
      icon: ArrowDownIcon,
      closeOnSelect: false,
      onSelect: () => {
        if (dentistsSummaryQuery.isFetchingNextPage) {
          return;
        }
        if (!dentistsSummaryQuery.hasNextPage) {
          return;
        }
        void dentistsSummaryQuery.fetchNextPage();
      }
    };

    return [...baseItems, loadMoreItem];
  }, [
    currentLevel.type,
    dentistsSummaryQuery,
    openDentistActionsLevel,
    router
  ]);

  const globalPatientsItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }
    const patients =
      patientsSummaryQuery.data?.pages.flatMap((page) => page.data) ?? [];
    return patients.map((patient) => {
      const name = `${patient.firstName} ${patient.lastName}`.trim();
      const patientName = name.length
        ? name
        : String(patient.customId ?? patient.id);
      return {
        id: `globalSearch.patient.${patient.id}`,
        labelKey: patientName,
        icon: UserIcon,
        keywords: [patient.firstName, patient.lastName, patient.customId ?? ''],
        onSelect: () => {
          router.navigate({
            to: '/patients/$patientId',
            params: { patientId: patient.id }
          });
        },
        onOpenSubLevel: () => {
          openPatientTabsLevel({
            patientId: patient.id,
            patientName
          });
        }
      };
    });
  }, [
    currentLevel.type,
    canShowGlobalSearch,
    patientsSummaryQuery.data,
    openPatientTabsLevel,
    router
  ]);

  const globalDentistsItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }
    const dentists =
      dentistsSummaryQuery.data?.pages.flatMap((page) => page.data) ?? [];
    return dentists.map((dentist) => {
      const dentistName = dentist.user.name;
      return {
        id: `globalSearch.dentist.${dentist.id}`,
        labelKey: dentistName,
        icon: StethoscopeIcon,
        keywords: [dentist.user.name, dentist.specialization ?? ''].filter(
          Boolean
        ),
        onSelect: () => {
          router.navigate({
            to: '/reservations',
            search: (prev) => ({ ...prev, dentistId: dentist.id })
          });
        },
        onOpenSubLevel: () => {
          openDentistActionsLevel({
            dentistId: dentist.id,
            dentistName
          });
        }
      };
    });
  }, [
    currentLevel.type,
    canShowGlobalSearch,
    dentistsSummaryQuery.data,
    openDentistActionsLevel,
    router
  ]);

  const breadcrumb = useMemo(() => {
    // Only show breadcrumb when we have at least 2 breadcrumb segments
    // (e.g., "Patients / John Doe" but not just "Settings")
    switch (currentLevel.type) {
      case 'root':
      case 'patients':
      case 'dentists':
      case 'settings':
      case 'sales':
        // Single segment breadcrumbs - don't show
        return undefined;
      case 'patientTabs':
        // 2 segments: "Patients / [Patient Name]"
        return `${t('commandPalette.items.patients')} / ${currentLevel.patientName}`;
      case 'dentistActions':
        // 2 segments: "Dentists / [Dentist Name]"
        return `${t('commandPalette.items.dentists')} / ${currentLevel.dentistName}`;
      default:
        return undefined;
    }
  }, [currentLevel, t]);

  // Generate settings items (used for both sub-level and deep search)
  const allSettingsItems = useMemo<CommandPaletteItem[]>(() => {
    const tabs: Array<{
      tab: SettingsTab;
      labelKey: string;
      icon: CommandPaletteItem['icon'];
    }> = [
      { tab: 'profile', labelKey: 'settings.tabs.profile', icon: UserIcon },
      {
        tab: 'appearance',
        labelKey: 'settings.tabs.appearance',
        icon: GearIcon
      },
      { tab: 'billing', labelKey: 'settings.tabs.billing', icon: GearIcon }
    ];

    return tabs.map((tabItem) => ({
      id: `settings.${tabItem.tab}`,
      labelKey: tabItem.labelKey,
      icon: tabItem.icon,
      onSelect: () => {
        router.navigate({
          to: '/settings',
          search: (prev) => ({ ...prev, tab: tabItem.tab })
        });
      }
    }));
  }, [router]);

  const settingsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'settings') {
      return [];
    }
    return allSettingsItems;
  }, [currentLevel.type, allSettingsItems]);

  // Generate sales items (used for both sub-level and deep search)
  const allSalesItems = useMemo<CommandPaletteItem[]>(() => {
    const tabs: Array<{ tab: SalesTab; labelKey: string }> = [
      { tab: 'all', labelKey: 'sales.table.tabs.all' },
      { tab: 'pending', labelKey: 'sales.table.tabs.pending' },
      { tab: 'partial', labelKey: 'sales.table.tabs.partial' },
      { tab: 'paid', labelKey: 'sales.table.tabs.paid' },
      { tab: 'overdue', labelKey: 'sales.table.tabs.overdue' }
    ];

    return tabs.map((tabItem) => ({
      id: `sales.${tabItem.tab}`,
      labelKey: tabItem.labelKey,
      icon: ChartLineUpIcon,
      onSelect: () => {
        router.navigate({
          to: '/sales',
          search: (prev) => ({ ...prev, tab: tabItem.tab })
        });
      }
    }));
  }, [router]);

  const salesGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'sales') {
      return [];
    }
    return allSalesItems;
  }, [currentLevel.type, allSalesItems]);

  // Deep search configuration for routes that support it
  const deepSearchConfigs = useMemo<DeepSearchConfig[]>(() => {
    return [
      {
        route: 'settings',
        parentLabelKey: 'commandPalette.items.settings',
        items: allSettingsItems
      },
      {
        route: 'sales',
        parentLabelKey: 'commandPalette.items.sales',
        items: allSalesItems
      }
    ];
  }, [allSettingsItems, allSalesItems]);

  const patientTabsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'patientTabs') {
      return [];
    }

    const tabs: Array<{
      tab: PatientDetailTab;
      labelKey: string;
      icon: CommandPaletteItem['icon'];
    }> = [
      {
        tab: 'patient-information',
        labelKey: 'patientDetail.tabs.patientInformation',
        icon: UserIcon
      },
      {
        tab: 'treatment-plans',
        labelKey: 'patientDetail.tabs.treatmentPlans',
        icon: CalendarCheckIcon
      },
      {
        tab: 'appointment-history',
        labelKey: 'patientDetail.tabs.appointmentHistory',
        icon: CalendarIcon
      }
    ];

    return tabs.map((tabItem) => ({
      id: `patientTabs.${currentLevel.patientId}.${tabItem.tab}`,
      labelKey: tabItem.labelKey,
      icon: tabItem.icon,
      onSelect: () => {
        router.navigate({
          to: '/patients/$patientId',
          params: { patientId: currentLevel.patientId },
          search: (prev) => ({ ...prev, tab: tabItem.tab })
        });
      }
    }));
  }, [currentLevel, router]);

  const dentistActionsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'dentistActions') {
      return [];
    }

    const dentistId = currentLevel.dentistId;

    const items: CommandPaletteItem[] = [
      {
        id: `dentistActions.${dentistId}.reservations`,
        labelKey: 'commandPalette.items.reservations',
        icon: CalendarCheckIcon,
        onSelect: () => {
          router.navigate({
            to: '/reservations',
            search: (prev) => ({ ...prev, dentistId })
          });
        }
      },
      {
        id: `dentistActions.${dentistId}.dentists`,
        labelKey: 'commandPalette.items.dentists',
        icon: StethoscopeIcon,
        onSelect: () => {
          router.navigate({ to: '/dentists' });
        }
      }
    ];

    return items;
  }, [currentLevel, router]);

  const augmentedRootGroups = useMemo<CommandPaletteGroup[]>(() => {
    return COMMAND_PALETTE_GROUPS.map((group) => ({
      ...group,
      items: group.items
        .filter((item) => {
          if (!item.to) return true;
          if (item.to === '/reservations' && isDentist) return false;
          const requiredPermission = getRoutePermission(item.to);
          if (!requiredPermission) return true;
          return hasPermission(requiredPermission);
        })
        .map((item) => {
          if (item.id === 'navigation.patients') {
            return { ...item, onOpenSubLevel: openPatientsLevel };
          }
          if (item.id === 'navigation.dentists') {
            return { ...item, onOpenSubLevel: openDentistsLevel };
          }
          if (item.id === 'navigation.settings') {
            return { ...item, onOpenSubLevel: openSettingsLevel };
          }
          if (item.id === 'navigation.sales') {
            return { ...item, onOpenSubLevel: openSalesLevel };
          }
          return item;
        })
    }));
  }, [hasPermission, isDentist, openDentistsLevel, openPatientsLevel, openSalesLevel, openSettingsLevel]);

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    switch (currentLevel.type) {
      case 'root': {
        const filteredGroups = filterGroups({
          groups: augmentedRootGroups,
          query: currentLevel.query,
          t
        });

        // Add deep search results when there's a query
        if (currentLevel.query.trim().length > 0) {
          const deepSearchResults = getDeepSearchItems({
            configs: deepSearchConfigs,
            query: currentLevel.query,
            t
          });

          if (deepSearchResults.length > 0) {
            // Add deep search results to the navigation group or create a new group
            const navigationGroup = filteredGroups.find(
              (g) => g.id === 'navigation'
            );
            if (navigationGroup) {
              // Append deep search results to existing navigation group
              navigationGroup.items = [
                ...navigationGroup.items,
                ...deepSearchResults
              ];
            } else {
              // Create a new group for deep search results
              filteredGroups.push({
                id: 'navigation',
                labelKey: 'commandPalette.groups.navigation',
                items: deepSearchResults
              });
            }
          }
        }

        // Add global patient/dentist search results
        if (canShowGlobalSearch) {
          if (globalPatientsItems.length > 0) {
            filteredGroups.push({
              id: 'globalSearchPatients',
              labelKey: 'commandPalette.groups.patients',
              items: globalPatientsItems
            });
          }
          if (globalDentistsItems.length > 0) {
            filteredGroups.push({
              id: 'globalSearchDentists',
              labelKey: 'commandPalette.groups.dentists',
              items: globalDentistsItems
            });
          }
        }

        return filteredGroups;
      }
      case 'patients':
        return [
          {
            id: 'patients',
            labelKey: 'commandPalette.groups.patients',
            items: patientsGroupItems
          }
        ];
      case 'patientTabs':
        return filterGroups({
          groups: [
            {
              id: 'patientTabs',
              labelKey: 'commandPalette.groups.patientTabs',
              items: patientTabsGroupItems
            }
          ],
          query: currentLevel.query,
          t
        });
      case 'dentists':
        return [
          {
            id: 'dentists',
            labelKey: 'commandPalette.groups.dentists',
            items: dentistsGroupItems
          }
        ];
      case 'dentistActions':
        return filterGroups({
          groups: [
            {
              id: 'dentistActions',
              labelKey: 'commandPalette.groups.doctorActions',
              items: dentistActionsGroupItems
            }
          ],
          query: currentLevel.query,
          t
        });
      case 'settings':
        return filterGroups({
          groups: [
            {
              id: 'settings',
              labelKey: 'commandPalette.groups.settings',
              items: settingsGroupItems
            }
          ],
          query: currentLevel.query,
          t
        });
      case 'sales':
        return filterGroups({
          groups: [
            {
              id: 'sales',
              labelKey: 'commandPalette.groups.sales',
              items: salesGroupItems
            }
          ],
          query: currentLevel.query,
          t
        });
      default:
        return [];
    }
  }, [
    augmentedRootGroups,
    canShowGlobalSearch,
    currentLevel,
    deepSearchConfigs,
    dentistActionsGroupItems,
    dentistsGroupItems,
    globalDentistsItems,
    globalPatientsItems,
    patientTabsGroupItems,
    patientsGroupItems,
    salesGroupItems,
    settingsGroupItems,
    t
  ]);

  const flatItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups]
  );

  useEffect(() => {
    if (!flatItems.length) {
      if (currentLevel.selectedId !== undefined) {
        setSelectedId(undefined);
      }
      return;
    }

    const exists = flatItems.some(
      (item) => item.id === currentLevel.selectedId
    );
    if (!exists) {
      setSelectedId(flatItems[0].id);
    }
  }, [currentLevel.selectedId, flatItems, setSelectedId]);

  const hasResults = groups.some((group) => group.items.length > 0);

  const onSelectItem = useCallback(
    (item: CommandPaletteItem) => {
      if (item.onSelect) {
        if (item.closeOnSelect !== false) {
          close();
        }
        item.onSelect();
        return;
      }

      if (!item.to) return;
      close();
      router.navigate({ to: item.to });
    },
    [close, router]
  );

  const openSubLevel = useCallback(() => {
    const selected = flatItems.find(
      (item) => item.id === currentLevel.selectedId
    );
    if (!selected?.onOpenSubLevel) {
      return false;
    }
    selected.onOpenSubLevel();
    return true;
  }, [currentLevel.selectedId, flatItems]);

  const canOpenSubLevel = useMemo(() => {
    const selected = flatItems.find(
      (item) => item.id === currentLevel.selectedId
    );
    return Boolean(selected?.onOpenSubLevel);
  }, [currentLevel.selectedId, flatItems]);

  const drillInKey = 'ArrowLeft' as const;
  const backKey = 'ArrowRight' as const;

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent) => {
      if (event.key === drillInKey) {
        const didOpen = openSubLevel();
        if (didOpen) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      }

      const shouldGoBack = event.key === backKey || event.key === 'Backspace';
      if (!shouldGoBack || !canGoBack) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      goBack();
    },
    [backKey, canGoBack, drillInKey, goBack, openSubLevel]
  );

  return {
    query: currentLevel.query,
    setQuery,
    groups,
    hasResults,
    selectedId: currentLevel.selectedId,
    setSelectedId,
    onSelectItem,
    isFetching,
    breadcrumb,
    canGoBack,
    goBack,
    openSubLevel,
    canOpenSubLevel,
    drillInKey,
    backKey,
    onKeyDown
  };
}
