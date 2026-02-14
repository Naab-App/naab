import {
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  CommandPaletteLevelState,
  CommandPaletteRootLevel,
  DeepSearchConfig
} from '@/@types/core/command-palette';
import { api } from '@/api';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { COMMAND_PALETTE_GROUPS } from '@/constants/core/command-palette';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useDebounce } from '@/hooks/common/use-debounce';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useDialogsStore } from '@/stores/dialogs/store';
import {
  type CommandPaletteTranslate,
  filterGroups,
  getDeepSearchItems,
  normalizeQuery,
  stripQuery
} from '@/utils/core/command-palette';
import {
  buildDentistActionItems,
  buildDentistItems,
  buildPatientItems,
  buildPatientTabsItems,
  buildSalesItems,
  buildSettingsItems,
  buildStaffItems,
  getCommandPaletteBreadcrumb
} from '@/utils/core/command-palette-item-builders';
import { canAccessRoute } from '@/utils/core/permission-evaluator';

export type CommandPaletteHook = ReturnType<typeof useCommandPalette>;

const ROOT_LEVEL: CommandPaletteRootLevel = {
  type: 'root',
  query: '',
  selectedId: undefined
};

const MIN_SEARCH_LENGTH = 2;
const DEBOUNCE_DELAY = 150;

function getLevelSearchValue(
  currentLevel: CommandPaletteLevelState,
  levelType: CommandPaletteLevelState['type']
): string {
  if (currentLevel.type !== levelType) {
    return '';
  }

  return stripQuery(currentLevel.query);
}

function resolveEntitySearchQuery(options: {
  currentLevelType: CommandPaletteLevelState['type'];
  targetLevelType: 'patients' | 'dentists';
  debouncedLevelSearch: string;
  shouldGlobalSearch: boolean;
  effectiveRootSearch: string;
}): string | undefined {
  if (options.currentLevelType === options.targetLevelType) {
    return options.debouncedLevelSearch || undefined;
  }

  if (options.shouldGlobalSearch) {
    return options.effectiveRootSearch;
  }

  return undefined;
}

function createSingleGroup(
  id: string,
  labelKey: string,
  items: CommandPaletteItem[]
): CommandPaletteGroup[] {
  return [
    {
      id,
      labelKey,
      items
    }
  ];
}

function createFilteredSingleGroup(options: {
  id: string;
  labelKey: string;
  items: CommandPaletteItem[];
  query: string;
  t: CommandPaletteTranslate;
}): CommandPaletteGroup[] {
  return filterGroups({
    groups: createSingleGroup(options.id, options.labelKey, options.items),
    query: options.query,
    t: options.t
  });
}

export function useCommandPalette() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hasPermission, isPermissionsReady, permissionsData } =
    usePermissions();

  const closeDialog = useDialogsStore((state) => state.close);
  const isOpen = useDialogsStore((state) => state.isOpen('commandPalette'));
  const commandPaletteOpenOptions = useDialogsStore((state) =>
    state.getData('commandPalette')
  );

  const close = useCallback(() => closeDialog('commandPalette'), [closeDialog]);

  const [levelStack, setLevelStack] = useState<CommandPaletteLevelState[]>([
    ROOT_LEVEL
  ]);

  const currentLevel = levelStack[levelStack.length - 1] ?? ROOT_LEVEL;
  const initialAutoOpenQuery = commandPaletteOpenOptions?.initialQuery;
  const autoOpenBypassConsumedRef = useRef(false);

  useEffect(() => {
    autoOpenBypassConsumedRef.current = false;
    if (!isOpen) {
      return;
    }
    setLevelStack([
      {
        ...ROOT_LEVEL,
        query: initialAutoOpenQuery ?? ''
      }
    ]);
  }, [isOpen, initialAutoOpenQuery]);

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
      autoOpenBypassConsumedRef.current = true;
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

  const openStaffLevel = useCallback(() => {
    pushLevel({ type: 'staff', query: '', selectedId: undefined });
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

  const navigateToPatient = useCallback(
    (patientId: string) => {
      close();
      router.navigate({
        to: '/patients/$patientId',
        params: { patientId }
      });
    },
    [close, router]
  );

  const navigateToDentists = useCallback(() => {
    close();
    router.navigate({ to: '/dentists' });
  }, [close, router]);

  const navigateToStaffMember = useCallback(
    (memberId: string) => {
      close();
      router.navigate({
        to: '/staff',
        search: { memberId }
      });
    },
    [close, router]
  );

  const patientsSearchValue = getLevelSearchValue(currentLevel, 'patients');
  const debouncedPatientsSearch = useDebounce(
    patientsSearchValue,
    DEBOUNCE_DELAY
  );

  const dentistsSearchValue = getLevelSearchValue(currentLevel, 'dentists');
  const debouncedDentistsSearch = useDebounce(
    dentistsSearchValue,
    DEBOUNCE_DELAY
  );

  const rootSearchValue = getLevelSearchValue(currentLevel, 'root');
  const shouldBypassAutoOpenRootDebounce =
    currentLevel.type === 'root' &&
    Boolean(initialAutoOpenQuery) &&
    !autoOpenBypassConsumedRef.current;
  const debouncedRootSearch = useDebounce(
    rootSearchValue,
    shouldBypassAutoOpenRootDebounce ? 0 : DEBOUNCE_DELAY
  );
  const effectiveRootSearch = shouldBypassAutoOpenRootDebounce
    ? rootSearchValue
    : debouncedRootSearch;
  const shouldGlobalSearch = effectiveRootSearch.length >= MIN_SEARCH_LENGTH;
  const isRootSearchInSync = rootSearchValue === effectiveRootSearch;
  const canShowGlobalSearch =
    rootSearchValue.length >= MIN_SEARCH_LENGTH &&
    shouldGlobalSearch &&
    isRootSearchInSync;

  const isRootLevel = currentLevel.type === 'root';
  const shouldPrefetchPatients =
    isRootLevel && currentLevel.selectedId === 'navigation.patients';
  const shouldPrefetchDentists =
    isRootLevel && currentLevel.selectedId === 'navigation.dentists';
  const shouldPrefetchStaff =
    isRootLevel && currentLevel.selectedId === 'navigation.staff';

  const patientsSearchQuery = resolveEntitySearchQuery({
    currentLevelType: currentLevel.type,
    targetLevelType: 'patients',
    debouncedLevelSearch: debouncedPatientsSearch,
    shouldGlobalSearch,
    effectiveRootSearch
  });

  const patientsSummaryQuery = api.patients.hooks.useInfinitePatientsSummary(
    patientsSearchQuery ?? '',
    {
      enabled:
        currentLevel.type === 'patients' ||
        shouldGlobalSearch ||
        shouldPrefetchPatients
    }
  );

  const dentistsSearchQuery = resolveEntitySearchQuery({
    currentLevelType: currentLevel.type,
    targetLevelType: 'dentists',
    debouncedLevelSearch: debouncedDentistsSearch,
    shouldGlobalSearch,
    effectiveRootSearch
  });

  const dentistsSummaryQuery = api.dentists.hooks.useInfiniteDentistsSummary(
    dentistsSearchQuery ?? '',
    {
      enabled:
        currentLevel.type === 'dentists' ||
        shouldGlobalSearch ||
        shouldPrefetchDentists
    }
  );

  const staffQuery = api.clinics.hooks.useListClinicStaff(undefined, {
    enabled:
      shouldGlobalSearch || currentLevel.type === 'staff' || shouldPrefetchStaff
  });

  const breadcrumb = useMemo(
    () => getCommandPaletteBreadcrumb(currentLevel, t),
    [currentLevel, t]
  );

  const patientsData = useMemo(
    () => patientsSummaryQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [patientsSummaryQuery.data]
  );

  const patientsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (!patientsData.length) {
      return [];
    }

    return buildPatientItems({
      patients: patientsData,
      idPrefix: 'patient',
      onSelect: (patient) => {
        navigateToPatient(patient.id);
      },
      onOpenSubLevel: (patient) => {
        openPatientTabsLevel({
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`
        });
      }
    });
  }, [navigateToPatient, openPatientTabsLevel, patientsData]);

  const globalPatientsItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }

    if (!hasPermission(PERMISSIONS.PATIENTS_READ) || !patientsData.length) {
      return [];
    }

    return buildPatientItems({
      patients: patientsData,
      idPrefix: 'globalSearch.patient',
      limit: 5,
      onSelect: (patient) => {
        navigateToPatient(patient.id);
      },
      onOpenSubLevel: (patient) => {
        openPatientTabsLevel({
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`
        });
      }
    });
  }, [
    currentLevel.type,
    canShowGlobalSearch,
    hasPermission,
    patientsData,
    navigateToPatient,
    openPatientTabsLevel
  ]);

  const dentistsData = useMemo(
    () => dentistsSummaryQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [dentistsSummaryQuery.data]
  );

  const dentistsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (!dentistsData.length) {
      return [];
    }

    return buildDentistItems({
      dentists: dentistsData,
      idPrefix: 'dentist',
      onSelect: navigateToDentists,
      onOpenSubLevel: (dentist) => {
        openDentistActionsLevel({
          dentistId: dentist.id,
          dentistName: dentist.user.name
        });
      }
    });
  }, [dentistsData, navigateToDentists, openDentistActionsLevel]);

  const globalDentistsItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }

    if (!hasPermission(PERMISSIONS.DENTISTS_READ) || !dentistsData.length) {
      return [];
    }

    return buildDentistItems({
      dentists: dentistsData,
      idPrefix: 'globalSearch.dentist',
      limit: 5,
      onSelect: navigateToDentists,
      onOpenSubLevel: (dentist) => {
        openDentistActionsLevel({
          dentistId: dentist.id,
          dentistName: dentist.user.name
        });
      }
    });
  }, [
    currentLevel.type,
    canShowGlobalSearch,
    hasPermission,
    dentistsData,
    navigateToDentists,
    openDentistActionsLevel
  ]);

  const staffMembers = useMemo(
    () => staffQuery.data?.members ?? [],
    [staffQuery.data]
  );

  const staffGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'staff' || !staffMembers.length) {
      return [];
    }

    const normalized = normalizeQuery(currentLevel.query);
    const filteredMembers = normalized.length
      ? staffMembers.filter((member) => {
          const searchText = normalizeQuery(
            [member.user.name, member.user.email, member.role].join(' ')
          );

          return searchText.includes(normalized);
        })
      : staffMembers;

    return buildStaffItems({
      staffMembers: filteredMembers,
      idPrefix: 'staff',
      onSelect: (member) => {
        navigateToStaffMember(member.id);
      }
    });
  }, [currentLevel, navigateToStaffMember, staffMembers]);

  const globalStaffItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }

    if (!hasPermission(PERMISSIONS.STAFF_READ) || !staffMembers.length) {
      return [];
    }

    const normalized = normalizeQuery(effectiveRootSearch);
    const filteredMembers = staffMembers.filter((member) => {
      const searchText = normalizeQuery(
        [member.user.name, member.user.email, member.role].join(' ')
      );

      return searchText.includes(normalized);
    });

    return buildStaffItems({
      staffMembers: filteredMembers,
      idPrefix: 'globalSearch.staff',
      limit: 5,
      onSelect: (member) => {
        navigateToStaffMember(member.id);
      }
    });
  }, [
    currentLevel.type,
    canShowGlobalSearch,
    hasPermission,
    staffMembers,
    effectiveRootSearch,
    navigateToStaffMember
  ]);

  const allSettingsItems = useMemo<CommandPaletteItem[]>(
    () =>
      buildSettingsItems((tab) => {
        close();
        router.navigate({
          to: '/settings',
          search: { tab }
        });
      }),
    [close, router]
  );

  const settingsGroupItems = useMemo<CommandPaletteItem[]>(
    () => (currentLevel.type === 'settings' ? allSettingsItems : []),
    [currentLevel.type, allSettingsItems]
  );

  const allSalesItems = useMemo<CommandPaletteItem[]>(
    () =>
      buildSalesItems((tab) => {
        close();
        router.navigate({
          to: '/sales',
          search: { tab }
        });
      }),
    [close, router]
  );

  const salesGroupItems = useMemo<CommandPaletteItem[]>(
    () => (currentLevel.type === 'sales' ? allSalesItems : []),
    [currentLevel.type, allSalesItems]
  );

  const deepSearchConfigs = useMemo<DeepSearchConfig[]>(() => {
    const configs: DeepSearchConfig[] = [
      {
        route: 'settings',
        parentLabelKey: 'commandPalette.items.settings',
        items: allSettingsItems
      }
    ];

    if (hasPermission(PERMISSIONS.INVOICES_READ)) {
      configs.push({
        route: 'sales',
        parentLabelKey: 'commandPalette.items.sales',
        items: allSalesItems
      });
    }

    return configs;
  }, [allSettingsItems, allSalesItems, hasPermission]);

  const patientTabsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'patientTabs') {
      return [];
    }

    return buildPatientTabsItems({
      patientId: currentLevel.patientId,
      onSelectTab: (tab) => {
        close();
        router.navigate({
          to: '/patients/$patientId',
          params: { patientId: currentLevel.patientId },
          search: { tab }
        });
      }
    });
  }, [currentLevel, close, router]);

  const dentistActionsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'dentistActions') {
      return [];
    }

    return buildDentistActionItems({
      dentistId: currentLevel.dentistId,
      onSelectReservations: (dentistId) => {
        close();
        router.navigate({
          to: '/reservations',
          search: { dentistId }
        });
      },
      onSelectDentists: () => {
        close();
        router.navigate({ to: '/dentists' });
      }
    });
  }, [currentLevel, close, router]);

  const augmentedRootGroups = useMemo<CommandPaletteGroup[]>(() => {
    if (!isPermissionsReady) {
      return [];
    }

    return COMMAND_PALETTE_GROUPS.map((group) => ({
      ...group,
      items: group.items
        .filter((item) => {
          if (!item.to) {
            return true;
          }

          return canAccessRoute(item.to, permissionsData);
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
          if (item.id === 'navigation.staff') {
            return { ...item, onOpenSubLevel: openStaffLevel };
          }

          return item;
        })
    })).filter((group) => group.items.length > 0);
  }, [
    isPermissionsReady,
    permissionsData,
    openDentistsLevel,
    openPatientsLevel,
    openSalesLevel,
    openSettingsLevel,
    openStaffLevel
  ]);

  const rawGroups = useMemo<CommandPaletteGroup[]>(() => {
    switch (currentLevel.type) {
      case 'root': {
        const shouldFilterRootNavigation =
          normalizeQuery(currentLevel.query).length >= MIN_SEARCH_LENGTH;
        const filteredGroups = filterGroups({
          groups: augmentedRootGroups,
          query: shouldFilterRootNavigation ? currentLevel.query : '',
          t
        });

        if (shouldFilterRootNavigation) {
          const deepSearchResults = getDeepSearchItems({
            configs: deepSearchConfigs,
            query: currentLevel.query,
            t
          });

          if (deepSearchResults.length > 0) {
            const navigationGroup = filteredGroups.find(
              (g) => g.id === 'navigation'
            );
            if (navigationGroup) {
              navigationGroup.items = [
                ...navigationGroup.items,
                ...deepSearchResults
              ];
            } else {
              filteredGroups.push({
                id: 'navigation',
                labelKey: 'commandPalette.groups.navigation',
                items: deepSearchResults
              });
            }
          }
        }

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
          if (globalStaffItems.length > 0) {
            filteredGroups.push({
              id: 'globalSearchStaff',
              labelKey: 'commandPalette.groups.staff',
              items: globalStaffItems
            });
          }
        }

        return filteredGroups;
      }
      case 'patients':
        return createSingleGroup(
          'patients',
          'commandPalette.groups.patients',
          patientsGroupItems
        );
      case 'patientTabs':
        return createFilteredSingleGroup({
          id: 'patientTabs',
          labelKey: 'commandPalette.groups.patientTabs',
          items: patientTabsGroupItems,
          query: currentLevel.query,
          t
        });
      case 'dentists':
        return createSingleGroup(
          'dentists',
          'commandPalette.groups.dentists',
          dentistsGroupItems
        );
      case 'dentistActions':
        return createFilteredSingleGroup({
          id: 'dentistActions',
          labelKey: 'commandPalette.groups.doctorActions',
          items: dentistActionsGroupItems,
          query: currentLevel.query,
          t
        });
      case 'settings':
        return createFilteredSingleGroup({
          id: 'settings',
          labelKey: 'commandPalette.groups.settings',
          items: settingsGroupItems,
          query: currentLevel.query,
          t
        });
      case 'sales':
        return createFilteredSingleGroup({
          id: 'sales',
          labelKey: 'commandPalette.groups.sales',
          items: salesGroupItems,
          query: currentLevel.query,
          t
        });
      case 'staff':
        return createSingleGroup(
          'staff',
          'commandPalette.groups.staff',
          staffGroupItems
        );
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
    globalStaffItems,
    patientTabsGroupItems,
    patientsGroupItems,
    salesGroupItems,
    settingsGroupItems,
    staffGroupItems,
    t
  ]);

  const isPatientsResultsScope =
    currentLevel.type === 'patients' || shouldGlobalSearch;
  const isDentistsResultsScope =
    currentLevel.type === 'dentists' || shouldGlobalSearch;
  const isStaffResultsScope =
    currentLevel.type === 'staff' || shouldGlobalSearch;

  const isFetchingVisibleResults =
    (isPatientsResultsScope && patientsSummaryQuery.isFetching) ||
    (isDentistsResultsScope && dentistsSummaryQuery.isFetching) ||
    (isStaffResultsScope && staffQuery.isFetching);

  const isSearchTransitioning =
    (currentLevel.type === 'root' && rootSearchValue !== effectiveRootSearch) ||
    (currentLevel.type === 'patients' &&
      patientsSearchValue !== debouncedPatientsSearch) ||
    (currentLevel.type === 'dentists' &&
      dentistsSearchValue !== debouncedDentistsSearch);

  const hasActiveSearchQuery =
    (currentLevel.type === 'root' && rootSearchValue.length > 0) ||
    (currentLevel.type === 'patients' && patientsSearchValue.length > 0) ||
    (currentLevel.type === 'dentists' && dentistsSearchValue.length > 0);

  const retainedGroupsRef = useRef<{
    key: string;
    groups: CommandPaletteGroup[];
  } | null>(null);

  const isWaitingForSearchData =
    (isPatientsResultsScope &&
      patientsSearchQuery !== undefined &&
      !patientsSummaryQuery.data &&
      !patientsSummaryQuery.isError) ||
    (isDentistsResultsScope &&
      dentistsSearchQuery !== undefined &&
      !dentistsSummaryQuery.data &&
      !dentistsSummaryQuery.isError) ||
    (isStaffResultsScope && !staffQuery.data && !staffQuery.isError);

  const shouldKeepPreviousResults =
    hasActiveSearchQuery &&
    retainedGroupsRef.current !== null &&
    (isSearchTransitioning ||
      isFetchingVisibleResults ||
      isWaitingForSearchData);
  const shouldUpdateRetainedGroups =
    !isSearchTransitioning &&
    !isFetchingVisibleResults &&
    !isWaitingForSearchData;

  const levelRetentionKey = useMemo(() => {
    switch (currentLevel.type) {
      case 'patientTabs':
        return `patientTabs:${currentLevel.patientId}`;
      case 'dentistActions':
        return `dentistActions:${currentLevel.dentistId}`;
      default:
        return currentLevel.type;
    }
  }, [currentLevel]);

  useEffect(() => {
    if (!shouldUpdateRetainedGroups) {
      return;
    }
    retainedGroupsRef.current = {
      key: levelRetentionKey,
      groups: rawGroups
    };
  }, [levelRetentionKey, rawGroups, shouldUpdateRetainedGroups]);

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    const hasRawResults = rawGroups.some((group) => group.items.length > 0);
    if (hasRawResults || !shouldKeepPreviousResults) {
      return rawGroups;
    }

    const retained = retainedGroupsRef.current;
    if (retained?.key === levelRetentionKey) {
      return retained.groups;
    }

    return rawGroups;
  }, [levelRetentionKey, rawGroups, shouldKeepPreviousResults]);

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

  const isFetching =
    patientsSummaryQuery.isFetching ||
    dentistsSummaryQuery.isFetching ||
    staffQuery.isFetching;

  const isFetchingNextPage =
    patientsSummaryQuery.isFetchingNextPage ||
    dentistsSummaryQuery.isFetchingNextPage;

  const hasNextPage =
    patientsSummaryQuery.hasNextPage || dentistsSummaryQuery.hasNextPage;

  const fetchNextPage = useCallback(() => {
    if (
      patientsSummaryQuery.hasNextPage &&
      !patientsSummaryQuery.isFetchingNextPage
    ) {
      patientsSummaryQuery.fetchNextPage();
    }
    if (
      dentistsSummaryQuery.hasNextPage &&
      !dentistsSummaryQuery.isFetchingNextPage
    ) {
      dentistsSummaryQuery.fetchNextPage();
    }
  }, [patientsSummaryQuery, dentistsSummaryQuery]);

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

  const drillInKey: 'ArrowLeft' | 'ArrowRight' = 'ArrowLeft';
  const backKey: 'ArrowLeft' | 'ArrowRight' = 'ArrowRight';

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

      if (event.key === 'Backspace' && currentLevel.query.length > 0) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      goBack();
    },
    [canGoBack, currentLevel.query.length, goBack, openSubLevel]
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
    isFetchingVisibleResults,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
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
