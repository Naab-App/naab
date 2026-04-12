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
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import {
  COMMAND_PALETTE_GROUPS,
  ENTITY_LIST_NAV_ITEMS
} from '@/constants/core/command-palette';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useDebounce } from '@/hooks/common/use-debounce';
import { useDirection } from '@/hooks/common/use-direction';
import { usePermissions } from '@/hooks/common/use-permissions';
import {
  useCommandPaletteEntityList,
  useGlobalEntitySearch
} from '@/hooks/core/command-palette-entity-list';
import type { EntityActionType } from '@/hooks/core/entity-actions';
import { useDialogsStore } from '@/stores/dialogs/store';
import {
  type CommandPaletteTranslate,
  filterGroups,
  getDeepSearchItems,
  normalizeQuery,
  stripQuery
} from '@/utils/core/command-palette';
import {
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
  query: ''
};

const MIN_SEARCH_LENGTH = 1;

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
  targetLevelType: 'patients';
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
  const { hasPermission, isPermissionsReady, permissionsData, isOwner } =
    usePermissions();
  const canAccessBilling =
    isPermissionsReady &&
    (isOwner || hasPermission(PERMISSIONS.SUBSCRIPTION_MANAGE));

  const closeDialog = useDialogsStore((state) => state.close);
  const isOpen = useDialogsStore((state) => state.isOpen('commandPalette'));
  const commandPaletteOpenOptions = useDialogsStore((state) =>
    state.getData('commandPalette')
  );

  const close = useCallback(() => closeDialog('commandPalette'), [closeDialog]);

  interface LevelStackEntry {
    level: CommandPaletteLevelState;
    savedSelectedId?: string;
  }

  const [levelStack, setLevelStack] = useState<LevelStackEntry[]>([
    { level: ROOT_LEVEL }
  ]);
  const [selectedId, setSelectedId] = useState<string | undefined>();

  const currentLevel = levelStack[levelStack.length - 1]?.level ?? ROOT_LEVEL;
  const initialAutoOpenQuery = commandPaletteOpenOptions?.initialQuery;
  const autoOpenBypassConsumedRef = useRef(false);

  useEffect(() => {
    autoOpenBypassConsumedRef.current = false;
    if (!isOpen) {
      return;
    }
    setLevelStack([
      {
        level: {
          ...ROOT_LEVEL,
          query: initialAutoOpenQuery ?? ''
        }
      }
    ]);
    setSelectedId(undefined);
  }, [isOpen, initialAutoOpenQuery]);

  const updateCurrentLevel = useCallback(
    (
      updater: (level: CommandPaletteLevelState) => CommandPaletteLevelState
    ) => {
      setLevelStack((prev) => {
        const existing = prev.length ? prev : [{ level: ROOT_LEVEL }];
        const currentEntry = existing[existing.length - 1] ?? {
          level: ROOT_LEVEL
        };
        const next = updater(currentEntry.level);

        return [...existing.slice(0, -1), { ...currentEntry, level: next }];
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

  const pushLevel = useCallback((next: CommandPaletteLevelState) => {
    setLevelStack((prev) => {
      const updated = prev.map((entry, i) =>
        i === prev.length - 1
          ? { ...entry, savedSelectedId: selectedIdRef.current }
          : entry
      );

      return [...updated, { level: next }];
    });
    setSelectedId(undefined);
  }, []);

  const goBack = useCallback(() => {
    setLevelStack((prev) => {
      if (prev.length <= 1) return prev.length ? prev : [{ level: ROOT_LEVEL }];

      const parentStack = prev.slice(0, -1);
      const parentEntry = parentStack[parentStack.length - 1];
      setSelectedId(parentEntry?.savedSelectedId);

      return parentStack;
    });
  }, []);

  const canGoBack = levelStack.length > 1;

  const openPatientsLevel = useCallback(() => {
    pushLevel({ type: 'patients', query: '' });
  }, [pushLevel]);

  const openSettingsLevel = useCallback(() => {
    pushLevel({ type: 'settings', query: '' });
  }, [pushLevel]);

  const openSalesLevel = useCallback(() => {
    pushLevel({ type: 'sales', query: '' });
  }, [pushLevel]);

  const openStaffLevel = useCallback(() => {
    pushLevel({ type: 'staff', query: '' });
  }, [pushLevel]);

  const openEntityListLevel = useCallback(
    (entityType: EntityActionType) => {
      pushLevel({ type: 'entityList', entityType, query: '' });
    },
    [pushLevel]
  );

  const openPatientTabsLevel = useCallback(
    (params: { patientId: string; patientName: string }) => {
      pushLevel({
        type: 'patientTabs',
        patientId: params.patientId,
        patientName: params.patientName,
        query: ''
      });
    },
    [pushLevel]
  );

  const navigateToPatient = useCallback(
    (patientId: string) => {
      void router
        .preloadRoute({
        to: '/patients/$patientId',
        params: { patientId }
        })
        .catch(() => undefined);
      close();
      router.navigate({
        to: '/patients/$patientId',
        params: { patientId }
      });
    },
    [close, router]
  );

  const navigateToStaffMember = useCallback(
    (memberId: string) => {
      void router
        .preloadRoute({
        to: '/staff',
        search: { memberId }
        })
        .catch(() => undefined);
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
    SEARCH_INPUT_DEBOUNCE_MS
  );

  const rootSearchValue = getLevelSearchValue(currentLevel, 'root');
  const shouldBypassAutoOpenRootDebounce =
    currentLevel.type === 'root' &&
    Boolean(initialAutoOpenQuery) &&
    !autoOpenBypassConsumedRef.current;
  const debouncedRootSearch = useDebounce(
    rootSearchValue,
    shouldBypassAutoOpenRootDebounce ? 0 : SEARCH_INPUT_DEBOUNCE_MS
  );
  const effectiveRootSearch = shouldBypassAutoOpenRootDebounce
    ? rootSearchValue
    : debouncedRootSearch;
  const shouldGlobalSearch =
    effectiveRootSearch.length >= MIN_SEARCH_LENGTH &&
    (currentLevel.type !== 'root' ||
      rootSearchValue.length >= MIN_SEARCH_LENGTH);
  const isRootSearchInSync = rootSearchValue === effectiveRootSearch;
  const canShowGlobalSearch =
    rootSearchValue.length >= MIN_SEARCH_LENGTH &&
    shouldGlobalSearch &&
    isRootSearchInSync;

  const isRootLevel = currentLevel.type === 'root';
  const shouldPrefetchPatients =
    isRootLevel && selectedId === 'navigation.patients';
  const shouldPrefetchStaff = isRootLevel && selectedId === 'navigation.staff';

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

  const staffQuery = api.clinics.hooks.useListClinicStaff(undefined, {
    enabled:
      shouldGlobalSearch || currentLevel.type === 'staff' || shouldPrefetchStaff
  });

  const entityListLevel =
    currentLevel.type === 'entityList' ? currentLevel : null;
  const entityList = useCommandPaletteEntityList(entityListLevel, close);

  const globalEntitySearch = useGlobalEntitySearch(
    effectiveRootSearch,
    shouldGlobalSearch && currentLevel.type === 'root',
    close
  );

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
          patientName: patient.fullName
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
          patientName: patient.fullName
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
        void router
          .preloadRoute({
          to: '/settings',
          search: { tab }
          })
          .catch(() => undefined);
        close();
        router.navigate({
          to: '/settings',
          search: { tab }
        });
      }, canAccessBilling),
    [canAccessBilling, close, router]
  );

  const settingsGroupItems = useMemo<CommandPaletteItem[]>(
    () => (currentLevel.type === 'settings' ? allSettingsItems : []),
    [currentLevel.type, allSettingsItems]
  );

  const allSalesItems = useMemo<CommandPaletteItem[]>(
    () =>
      buildSalesItems((tab) => {
        void router
          .preloadRoute({
          to: '/sales',
          search: { tab }
          })
          .catch(() => undefined);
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
        void router
          .preloadRoute({
            to: '/patients/$patientId',
            params: { patientId: currentLevel.patientId },
            search: { tab }
          })
          .catch(() => undefined);
        close();
        router.navigate({
          to: '/patients/$patientId',
          params: { patientId: currentLevel.patientId },
          search: { tab }
        });
      }
    });
  }, [currentLevel, close, router]);

  const augmentedRootGroups = useMemo<CommandPaletteGroup[]>(() => {
    return COMMAND_PALETTE_GROUPS.map((group) => {
      const filteredItems = group.items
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
          if (item.id === 'navigation.settings') {
            return { ...item, onOpenSubLevel: openSettingsLevel };
          }
          if (item.id === 'navigation.sales') {
            return { ...item, onOpenSubLevel: openSalesLevel };
          }
          if (item.id === 'navigation.staff') {
            return { ...item, onOpenSubLevel: openStaffLevel };
          }

          const entityNavItem = ENTITY_LIST_NAV_ITEMS.find(
            (n) => n.id === item.id
          );
          if (entityNavItem) {
            return {
              ...item,
              onOpenSubLevel: () =>
                openEntityListLevel(entityNavItem.entityType)
            };
          }

          return item;
        });

      const sortedItems = filteredItems.sort((a, b) => {
        const aIsDashboard = a.id === 'navigation.dashboard';
        const bIsDashboard = b.id === 'navigation.dashboard';
        if (aIsDashboard && !bIsDashboard) return -1;
        if (!aIsDashboard && bIsDashboard) return 1;

        const aHasSecondStep = Boolean(a.onOpenSubLevel);
        const bHasSecondStep = Boolean(b.onOpenSubLevel);
        if (aHasSecondStep && !bHasSecondStep) return -1;
        if (!aHasSecondStep && bHasSecondStep) return 1;

        return 0;
      });

      return { ...group, items: sortedItems };
    }).filter((group) => group.items.length > 0);
  }, [
    isPermissionsReady,
    permissionsData,
    openPatientsLevel,
    openSalesLevel,
    openSettingsLevel,
    openStaffLevel,
    openEntityListLevel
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
          if (globalStaffItems.length > 0) {
            filteredGroups.push({
              id: 'globalSearchStaff',
              labelKey: 'commandPalette.groups.staff',
              items: globalStaffItems
            });
          }

          for (const group of globalEntitySearch.groups) {
            filteredGroups.push(group);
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
      case 'entityList': {
        const navItem = ENTITY_LIST_NAV_ITEMS.find(
          (n) => n.entityType === currentLevel.entityType
        );
        const groupLabelKey =
          navItem?.groupLabelKey ?? 'commandPalette.groups.navigation';

        return createSingleGroup(
          `entityList.${currentLevel.entityType}`,
          groupLabelKey,
          entityList.items
        );
      }
      default:
        return [];
    }
  }, [
    augmentedRootGroups,
    canShowGlobalSearch,
    currentLevel,
    deepSearchConfigs,
    entityList.items,
    globalEntitySearch.groups,
    globalPatientsItems,
    globalStaffItems,
    patientTabsGroupItems,
    patientsGroupItems,
    salesGroupItems,
    settingsGroupItems,
    staffGroupItems,
    t
  ]);

  const isGlobalSearchVisible = canShowGlobalSearch;

  const isFetchingVisibleResults =
    (currentLevel.type === 'patients' && patientsSummaryQuery.isFetching) ||
    (currentLevel.type === 'staff' && staffQuery.isFetching) ||
    (currentLevel.type === 'entityList' && entityList.isFetching) ||
    (isGlobalSearchVisible &&
      (patientsSummaryQuery.isFetching ||
        staffQuery.isFetching ||
        globalEntitySearch.isFetching));

  const isSearchTransitioning =
    (currentLevel.type === 'root' &&
      rootSearchValue !== effectiveRootSearch &&
      rootSearchValue.length > 0) ||
    (currentLevel.type === 'patients' &&
      patientsSearchValue !== debouncedPatientsSearch);

  const hasActiveSearchQuery =
    (currentLevel.type === 'root' &&
      normalizeQuery(currentLevel.query).length > 0) ||
    (currentLevel.type === 'patients' &&
      normalizeQuery(currentLevel.query).length > 0);

  const retainedGroupsRef = useRef<{
    key: string;
    groups: CommandPaletteGroup[];
  } | null>(null);

  const isWaitingForSearchData =
    (currentLevel.type === 'patients' &&
      patientsSearchQuery !== undefined &&
      !patientsSummaryQuery.data &&
      !patientsSummaryQuery.isError) ||
    (currentLevel.type === 'staff' &&
      !staffQuery.data &&
      !staffQuery.isError) ||
    (isGlobalSearchVisible &&
      ((patientsSearchQuery !== undefined &&
        !patientsSummaryQuery.data &&
        !patientsSummaryQuery.isError) ||
        (!staffQuery.data && !staffQuery.isError)));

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
      case 'entityList':
        return `entityList:${currentLevel.entityType}`;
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
    if (
      currentLevel.type === 'root' &&
      normalizeQuery(currentLevel.query).length === 0
    ) {
      return rawGroups;
    }

    const hasRawResults = rawGroups.some((group) => group.items.length > 0);
    if (hasRawResults || !shouldKeepPreviousResults) {
      return rawGroups;
    }

    const retained = retainedGroupsRef.current;
    if (retained?.key === levelRetentionKey) {
      return retained.groups;
    }

    return rawGroups;
  }, [currentLevel, levelRetentionKey, rawGroups, shouldKeepPreviousResults]);

  const flatItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups]
  );

  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  const flatItemsRef = useRef(flatItems);
  flatItemsRef.current = flatItems;

  useEffect(() => {
    if (!flatItems.length) {
      if (selectedId !== undefined) {
        setSelectedId(undefined);
      }

      return;
    }

    const exists = flatItems.some((item) => item.id === selectedId);
    if (!exists) {
      setSelectedId(flatItems[0]?.id);
    }
  }, [selectedId, flatItems]);

  const hasResults = groups.some((group) => group.items.length > 0);
  const hasRawResults = rawGroups.some((group) => group.items.length > 0);
  const isResolvingVisibleResults =
    isSearchTransitioning || isFetchingVisibleResults || isWaitingForSearchData;

  const isFetching =
    patientsSummaryQuery.isFetching ||
    staffQuery.isFetching ||
    entityList.isFetching ||
    globalEntitySearch.isFetching;

  const isFetchingNextPage = patientsSummaryQuery.isFetchingNextPage;

  const hasNextPage = patientsSummaryQuery.hasNextPage;

  const fetchNextPage = useCallback(() => {
    if (
      patientsSummaryQuery.hasNextPage &&
      !patientsSummaryQuery.isFetchingNextPage
    ) {
      patientsSummaryQuery.fetchNextPage();
    }
  }, [patientsSummaryQuery]);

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
      void router.preloadRoute({ to: item.to }).catch(() => undefined);
      close();
      router.navigate({ to: item.to });
    },
    [close, router]
  );

  const openSubLevel = useCallback(() => {
    const selected = flatItemsRef.current.find(
      (item) => item.id === selectedIdRef.current
    );
    if (!selected?.onOpenSubLevel) {
      return false;
    }
    selected.onOpenSubLevel();

    return true;
  }, []);

  const canOpenSubLevel = useMemo(() => {
    const selected = flatItems.find((item) => item.id === selectedId);

    return Boolean(selected?.onOpenSubLevel);
  }, [selectedId, flatItems]);

  const direction = useDirection();
  const isRtl = direction === 'rtl';
  const drillInKey: 'ArrowLeft' | 'ArrowRight' = isRtl
    ? 'ArrowLeft'
    : 'ArrowRight';
  const backKey: 'ArrowLeft' | 'ArrowRight' = isRtl
    ? 'ArrowRight'
    : 'ArrowLeft';

  const canGoBackRef = useRef(canGoBack);
  canGoBackRef.current = canGoBack;

  const currentQueryLengthRef = useRef(currentLevel.query.length);
  currentQueryLengthRef.current = currentLevel.query.length;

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
      if (!shouldGoBack || !canGoBackRef.current) {
        return;
      }

      if (event.key === 'Backspace' && currentQueryLengthRef.current > 0) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      goBack();
    },
    [drillInKey, backKey, goBack, openSubLevel]
  );

  return {
    query: currentLevel.query,
    setQuery,
    groups,
    hasResults,
    hasRawResults,
    selectedId,
    setSelectedId,
    onSelectItem,
    isFetching,
    isFetchingVisibleResults,
    isResolvingVisibleResults,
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
