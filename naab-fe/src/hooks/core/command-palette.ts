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
import { commandPalette } from '@/lib/convex/data/command-palette';
import type {
  CommandPaletteUnifiedEntitySearchEntityBucket,
  CommandPaletteUnifiedEntitySearchQueryParams
} from '@/lib/convex/data/command-palette';
import { queries as commandPaletteQueries } from '@/lib/convex/data/command-palette/queries';
import {
  type GetInvoicesQueryParams,
  type InvoiceListItem,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { GC_TIME } from '@/lib/convex/query-timing';
import { warmSettingsBillingRouteData } from '@/lib/routing/app-route-data-warmers';
import { requestReservationsPageWarmMount } from '@/lib/routing/reservations-page-module';
import { useQueryClient } from '@tanstack/react-query';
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
import { useDebounce } from '@/hooks/common/debounce';
import { useDirection } from '@/hooks/common/direction';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import {
  type EntityActionType,
  useEntityActions
} from '@/hooks/core/entity-actions';
import { openPaymentDialogForSalesInvoice } from '@/hooks/pages/_app/sales/payment-dialog';
import { useDialogsStore } from '@/stores/dialogs/store';
import {
  type CommandPaletteTranslate,
  filterGroups,
  getDeepSearchItems,
  normalizeQuery,
  stripQuery
} from '@/utils/core/command-palette';
import {
  type CommandPalettePatientSummary,
  type CommandPaletteStaffMemberSummary,
  buildInvoiceItems,
  buildPatientItems,
  buildPatientTabsItems,
  buildSettingsItems,
  buildStaffItems,
  formatReportExportCommandPaletteItem,
  getCommandPaletteBreadcrumb
} from '@/utils/core/command-palette-item-builders';

export type CommandPaletteHook = ReturnType<typeof useCommandPalette>;

const ROOT_LEVEL: CommandPaletteRootLevel = {
  type: 'root',
  query: ''
};

const MIN_SEARCH_LENGTH = 1;
const GLOBAL_SEARCH_LIMIT = 5;
const DRILLDOWN_SEARCH_LIMIT = 200;
const fetchNextPage = async () => undefined;

type EntitySearchBucket = keyof CommandPaletteUnifiedEntitySearchEntityBucket;
type UnifiedSearchBucket = NonNullable<
  CommandPaletteUnifiedEntitySearchQueryParams['buckets']
>[number];

const ENTITY_SEARCH_BUCKETS: Record<EntityActionType, EntitySearchBucket> = {
  branches: 'branches',
  reports: 'exportJobs',
  treatments: 'treatments',
  medicines: 'medicines',
  stock: 'stockItems',
  allergies: 'allergies'
};

const GLOBAL_ENTITY_SEARCH_BUCKETS = Object.entries(ENTITY_SEARCH_BUCKETS).map(
  ([entityType, bucket]) => ({
    entityType: entityType as EntityActionType,
    bucket
  })
);

function getLevelSearchValue(
  currentLevel: CommandPaletteLevelState,
  levelType: CommandPaletteLevelState['type']
): string {
  return currentLevel.type === levelType ? stripQuery(currentLevel.query) : '';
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

function createDrilldownPrefetchParams(
  buckets: UnifiedSearchBucket[]
): CommandPaletteUnifiedEntitySearchQueryParams {
  return {
    search: '',
    limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
    buckets
  };
}

function getNavigationItemUnifiedSearchPrefetchParams(
  item: CommandPaletteItem
): CommandPaletteUnifiedEntitySearchQueryParams | undefined {
  if (item.id === 'navigation.patients') {
    return createDrilldownPrefetchParams(['patients']);
  }

  if (item.id === 'navigation.staff') {
    return createDrilldownPrefetchParams(['staff']);
  }

  const entityNavItem = ENTITY_LIST_NAV_ITEMS.find((n) => n.id === item.id);
  if (!entityNavItem) {
    return undefined;
  }

  return createDrilldownPrefetchParams([
    ENTITY_SEARCH_BUCKETS[entityNavItem.entityType] as UnifiedSearchBucket
  ]);
}

export function useCommandPalette() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();

  const closeDialog = useDialogsStore((state) => state.close);
  const setEnterPressed = useDialogsStore((state) => state.setEnterPressed);
  const isOpen = useDialogsStore((state) => state.isOpen('commandPalette'));
  const commandPaletteOpenOptions = useDialogsStore((state) =>
    state.getData('commandPalette')
  );

  const close = useCallback(() => closeDialog('commandPalette'), [closeDialog]);
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();

  const prefetchUnifiedEntitySearch = useCallback(
    (params: CommandPaletteUnifiedEntitySearchQueryParams) => {
      void queryClient
        .prefetchQuery({
          ...commandPaletteQueries.unifiedEntitySearch(params),
          gcTime: GC_TIME.SHORT
        })
        .catch(() => undefined);
    },
    [queryClient]
  );

  const prefetchSalesInvoices = useCallback(() => {
    void queryClient
      .prefetchQuery({
        ...invoiceQueries.list({ limit: DRILLDOWN_SEARCH_LIMIT }),
        gcTime: GC_TIME.SHORT
      })
      .catch(() => undefined);
  }, [queryClient]);

  const withItemPrefetch = useCallback(
    (
      item: CommandPaletteItem,
      unifiedSearchParams?: CommandPaletteUnifiedEntitySearchQueryParams
    ): CommandPaletteItem => ({
      ...item,
      onPrefetch: () => {
        item.onPrefetch?.();
        if (unifiedSearchParams) {
          prefetchUnifiedEntitySearch(unifiedSearchParams);
        }
        if (item.id === 'navigation.sales') {
          prefetchSalesInvoices();
        }
      }
    }),
    [prefetchSalesInvoices, prefetchUnifiedEntitySearch]
  );

  interface LevelStackEntry {
    level: CommandPaletteLevelState;
    savedSelectedId?: string;
  }

  const [levelStack, setLevelStack] = useState<LevelStackEntry[]>([
    { level: ROOT_LEVEL }
  ]);
  const [selectionRestore, setSelectionRestore] = useState<{
    key: number;
    selectedId?: string;
  }>({ key: 0 });
  const selectedIdRef = useRef<string | undefined>(undefined);

  const currentLevel = levelStack[levelStack.length - 1]?.level ?? ROOT_LEVEL;
  const currentLevelStackIndex = Math.max(levelStack.length - 1, 0);
  const initialAutoOpenQuery = commandPaletteOpenOptions?.initialQuery;
  const autoOpenBypassConsumedRef = useRef(false);
  const prefetchedItemIdsRef = useRef(new Set<string>());
  const levelScrollTopsRef = useRef<number[]>([0]);
  const currentLevelStackIndexRef = useRef(currentLevelStackIndex);
  currentLevelStackIndexRef.current = currentLevelStackIndex;

  useEffect(() => {
    autoOpenBypassConsumedRef.current = false;
    if (!isOpen) {
      return;
    }
    prefetchedItemIdsRef.current.clear();
    levelScrollTopsRef.current = [0];
    setLevelStack([
      {
        level: {
          ...ROOT_LEVEL,
          query: initialAutoOpenQuery ?? ''
        }
      }
    ]);
    selectedIdRef.current = undefined;
    setSelectionRestore((current) => ({ key: current.key + 1 }));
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
      levelScrollTopsRef.current[currentLevelStackIndexRef.current] = 0;
      updateCurrentLevel((level) => ({ ...level, query: value }));
    },
    [updateCurrentLevel]
  );

  const saveCurrentLevelScrollTop = useCallback((scrollTop: number) => {
    levelScrollTopsRef.current[currentLevelStackIndexRef.current] = scrollTop;
  }, []);

  const pushLevel = useCallback((next: CommandPaletteLevelState) => {
    const nextStackIndex = currentLevelStackIndexRef.current + 1;
    levelScrollTopsRef.current = levelScrollTopsRef.current.slice(
      0,
      nextStackIndex
    );
    levelScrollTopsRef.current[nextStackIndex] = 0;

    setLevelStack((prev) => {
      const updated = prev.map((entry, i) =>
        i === prev.length - 1
          ? { ...entry, savedSelectedId: selectedIdRef.current }
          : entry
      );

      return [...updated, { level: next }];
    });
    selectedIdRef.current = undefined;
    setSelectionRestore((current) => ({ key: current.key + 1 }));
  }, []);

  const goBack = useCallback(() => {
    if (levelStack.length <= 1) {
      return;
    }

    const parentStack = levelStack.slice(0, -1);
    const parentEntry = parentStack[parentStack.length - 1];
    levelScrollTopsRef.current = levelScrollTopsRef.current.slice(
      0,
      parentStack.length
    );
    selectedIdRef.current = undefined;
    setLevelStack(parentStack.length ? parentStack : [{ level: ROOT_LEVEL }]);
    setSelectionRestore((current) => ({
      key: current.key + 1,
      selectedId: parentEntry?.savedSelectedId
    }));
  }, [levelStack]);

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
  const staffSearchValue = getLevelSearchValue(currentLevel, 'staff');
  const debouncedStaffSearch = useDebounce(
    staffSearchValue,
    SEARCH_INPUT_DEBOUNCE_MS
  );
  const salesSearchValue = getLevelSearchValue(currentLevel, 'sales');
  const debouncedSalesSearch = useDebounce(
    salesSearchValue,
    SEARCH_INPUT_DEBOUNCE_MS
  );
  const entityListSearchValue =
    currentLevel.type === 'entityList' ? stripQuery(currentLevel.query) : '';
  const debouncedEntityListSearch = useDebounce(
    entityListSearchValue,
    SEARCH_INPUT_DEBOUNCE_MS
  );

  const rootSearchValue = getLevelSearchValue(currentLevel, 'root');
  const shouldBypassAutoOpenRootDebounce =
    currentLevel.type === 'root' &&
    !!initialAutoOpenQuery &&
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

  const entityListBucket =
    currentLevel.type === 'entityList'
      ? ENTITY_SEARCH_BUCKETS[currentLevel.entityType]
      : undefined;
  const unifiedSearchParams = useMemo<
    CommandPaletteUnifiedEntitySearchQueryParams | undefined
  >(() => {
    switch (currentLevel.type) {
      case 'root':
        return canShowGlobalSearch
          ? {
              search: effectiveRootSearch,
              limitPerGroup: GLOBAL_SEARCH_LIMIT
            }
          : undefined;
      case 'patients':
        return {
          search: debouncedPatientsSearch,
          limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
          buckets: ['patients']
        };
      case 'staff':
        return {
          search: debouncedStaffSearch,
          limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
          buckets: ['staff']
        };
      case 'entityList':
        return entityListBucket
          ? {
              search: debouncedEntityListSearch,
              limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
              buckets: [entityListBucket]
            }
          : undefined;
      default:
        return undefined;
    }
  }, [
    canShowGlobalSearch,
    currentLevel,
    debouncedEntityListSearch,
    debouncedPatientsSearch,
    debouncedStaffSearch,
    effectiveRootSearch,
    entityListBucket
  ]);
  const unifiedSearch = commandPalette.useGetUnifiedEntitySearch(
    unifiedSearchParams,
    { enabled: !!unifiedSearchParams }
  );
  const unifiedData = unifiedSearch.data;
  const salesInvoiceQueryParams = useMemo<
    GetInvoicesQueryParams | undefined
  >(() => {
    if (currentLevel.type !== 'sales') {
      return undefined;
    }

    return {
      limit: DRILLDOWN_SEARCH_LIMIT,
      ...(debouncedSalesSearch ? { search: debouncedSalesSearch } : {})
    };
  }, [currentLevel.type, debouncedSalesSearch]);
  const salesInvoicesQuery = invoiceHooks.useGetInvoices(
    salesInvoiceQueryParams,
    { enabled: currentLevel.type === 'sales' }
  );

  const branchActions = useEntityActions('branches');
  const treatmentActions = useEntityActions('treatments');
  const allergyActions = useEntityActions('allergies');
  const stockActions = useEntityActions('stock');
  const medicineActions = useEntityActions('medicines');
  const reportActions = useEntityActions('reports');
  const entityActionsByType = useMemo(
    () => ({
      branches: branchActions,
      treatments: treatmentActions,
      allergies: allergyActions,
      stock: stockActions,
      medicines: medicineActions,
      reports: reportActions
    }),
    [
      allergyActions,
      branchActions,
      medicineActions,
      reportActions,
      stockActions,
      treatmentActions
    ]
  );

  const breadcrumb = useMemo(
    () => getCommandPaletteBreadcrumb(currentLevel, t),
    [currentLevel, t]
  );

  const patientsData: CommandPalettePatientSummary[] =
    currentLevel.type === 'patients' ? (unifiedData?.patients ?? []) : [];
  const canAccessBillingSettings =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.SUBSCRIPTION_READ);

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

    const globalPatientRows = unifiedData?.patients ?? [];
    if (!globalPatientRows.length) {
      return [];
    }

    return buildPatientItems({
      patients: globalPatientRows,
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
    unifiedData?.patients,
    navigateToPatient,
    openPatientTabsLevel
  ]);

  const staffMembers: CommandPaletteStaffMemberSummary[] =
    currentLevel.type === 'staff' ? (unifiedData?.staff ?? []) : [];

  const staffGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'staff' || !staffMembers.length) {
      return [];
    }

    return buildStaffItems({
      staffMembers,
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

    const globalStaffRows = unifiedData?.staff ?? [];
    if (!globalStaffRows.length) {
      return [];
    }

    return buildStaffItems({
      staffMembers: globalStaffRows,
      idPrefix: 'globalSearch.staff',
      limit: 5,
      onSelect: (member) => {
        navigateToStaffMember(member.id);
      }
    });
  }, [
    currentLevel.type,
    canShowGlobalSearch,
    unifiedData?.staff,
    navigateToStaffMember
  ]);

  const entityListItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'entityList' || !entityListBucket) {
      return [];
    }

    const navItem = ENTITY_LIST_NAV_ITEMS.find(
      (n) => n.entityType === currentLevel.entityType
    );
    if (!navItem) {
      return [];
    }

    const items = unifiedData?.[entityListBucket] ?? [];

    return items.map((item) => {
      const reportItem =
        currentLevel.entityType === 'reports'
          ? formatReportExportCommandPaletteItem({
              name: item.name,
              language: i18n.language,
              t
            })
          : null;

      return {
        id: `${currentLevel.entityType}.${item.id}`,
        labelKey: reportItem?.label ?? item.name,
        icon: navItem.icon,
        keywords: reportItem?.keywords ?? [item.name],
        onSelect: () => {
          entityActionsByType[currentLevel.entityType].click(item);
        }
      };
    });
  }, [
    currentLevel,
    entityActionsByType,
    entityListBucket,
    i18n.language,
    t,
    unifiedData
  ]);

  const globalEntityGroups = useMemo<CommandPaletteGroup[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch || !unifiedData) {
      return [];
    }

    return GLOBAL_ENTITY_SEARCH_BUCKETS.flatMap(({ entityType, bucket }) => {
      const navItem = ENTITY_LIST_NAV_ITEMS.find(
        (n) => n.entityType === entityType
      );
      const items = unifiedData[bucket] as { id: string; name: string }[];
      if (!navItem || items.length === 0) {
        return [];
      }

      return [
        {
          id: `globalSearch.${entityType}`,
          labelKey: navItem.groupLabelKey,
          items: items.map((item) => {
            const reportItem =
              entityType === 'reports'
                ? formatReportExportCommandPaletteItem({
                    name: item.name,
                    language: i18n.language,
                    t
                  })
                : null;

            return {
              id: `globalSearch.${entityType}.${item.id}`,
              labelKey: reportItem?.label ?? item.name,
              icon: navItem.icon,
              keywords: reportItem?.keywords ?? [item.name],
              onSelect: () => {
                entityActionsByType[entityType].click(item);
              }
            };
          })
        }
      ];
    });
  }, [
    canShowGlobalSearch,
    currentLevel.type,
    entityActionsByType,
    i18n.language,
    t,
    unifiedData
  ]);

  const allSettingsItems = useMemo<CommandPaletteItem[]>(
    () =>
      buildSettingsItems(
        (tab) => {
          close();
          router.navigate({
            to: '/settings',
            search: { tab }
          });
        },
        (tab) => {
          if (tab === 'billing' && canAccessBillingSettings) {
            void warmSettingsBillingRouteData(queryClient);
          }
        },
        { canAccessBilling: canAccessBillingSettings }
      ),
    [canAccessBillingSettings, close, queryClient, router]
  );

  const settingsGroupItems = useMemo<CommandPaletteItem[]>(
    () => (currentLevel.type === 'settings' ? allSettingsItems : []),
    [currentLevel.type, allSettingsItems]
  );

  const salesInvoices: InvoiceListItem[] =
    currentLevel.type === 'sales' ? (salesInvoicesQuery.data?.data ?? []) : [];

  const salesGroupItems = useMemo<CommandPaletteItem[]>(
    () =>
      currentLevel.type === 'sales'
        ? buildInvoiceItems({
            invoices: salesInvoices,
            idPrefix: 'invoice',
            getStatusLabel: (status) => t(`sales.table.status.${status}`),
            onSelect: (invoice) => {
              openPaymentDialogForSalesInvoice(invoice);
            }
          })
        : [],
    [currentLevel.type, salesInvoices, t]
  );

  const deepSearchConfigs = useMemo<DeepSearchConfig[]>(() => {
    return [
      {
        route: 'settings',
        parentLabelKey: 'commandPalette.items.settings',
        items: allSettingsItems
      }
    ];
  }, [allSettingsItems]);

  const patientTabsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'patientTabs') {
      return [];
    }

    return buildPatientTabsItems({
      patientId: currentLevel.patientId,
      clinicalTabsAllowed: permissions.isPermissionsReady
        ? visitsTreatmentPlansPermissions.canView
        : undefined,
      onSelectTab: (tab) => {
        close();
        router.navigate({
          to: '/patients/$patientId',
          params: { patientId: currentLevel.patientId },
          search: { tab }
        });
      }
    });
  }, [
    visitsTreatmentPlansPermissions.canView,
    currentLevel,
    close,
    permissions.isPermissionsReady,
    router
  ]);

  const augmentedRootGroups = useMemo<CommandPaletteGroup[]>(() => {
    return COMMAND_PALETTE_GROUPS.map((group) => {
      const filteredItems = group.items
        .filter((item) => {
          if (!item.permissionRequirement) {
            return true;
          }

          return (
            permissions.isPermissionsReady &&
            permissions.canAccess(item.permissionRequirement)
          );
        })
        .map((item) => {
          const itemWithPrefetch = withItemPrefetch(
            item,
            getNavigationItemUnifiedSearchPrefetchParams(item)
          );

          if (item.id === 'navigation.patients') {
            return { ...itemWithPrefetch, onOpenSubLevel: openPatientsLevel };
          }
          if (item.id === 'navigation.settings') {
            return { ...itemWithPrefetch, onOpenSubLevel: openSettingsLevel };
          }
          if (item.id === 'navigation.sales') {
            return { ...itemWithPrefetch, onOpenSubLevel: openSalesLevel };
          }
          if (item.id === 'navigation.staff') {
            return { ...itemWithPrefetch, onOpenSubLevel: openStaffLevel };
          }

          const entityNavItem = ENTITY_LIST_NAV_ITEMS.find(
            (n) => n.id === item.id
          );
          if (entityNavItem) {
            return {
              ...itemWithPrefetch,
              onOpenSubLevel: () =>
                openEntityListLevel(entityNavItem.entityType)
            };
          }

          return itemWithPrefetch;
        });

      const sortedItems = filteredItems.sort((a, b) => {
        const aIsDashboard = a.id === 'navigation.dashboard';
        const bIsDashboard = b.id === 'navigation.dashboard';
        if (aIsDashboard && !bIsDashboard) return -1;
        if (!aIsDashboard && bIsDashboard) return 1;

        const aHasSecondStep = !!a.onOpenSubLevel;
        const bHasSecondStep = !!b.onOpenSubLevel;
        if (aHasSecondStep && !bHasSecondStep) return -1;
        if (!aHasSecondStep && bHasSecondStep) return 1;

        return 0;
      });

      return { ...group, items: sortedItems };
    }).filter((group) => group.items.length > 0);
  }, [
    openPatientsLevel,
    openSalesLevel,
    openSettingsLevel,
    openStaffLevel,
    openEntityListLevel,
    permissions.canAccess,
    permissions.isPermissionsReady,
    withItemPrefetch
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

          for (const group of globalEntityGroups) {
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
          entityListItems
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
    entityListItems,
    globalEntityGroups,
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
  const isUnifiedSearchLoading =
    !!unifiedSearchParams && unifiedSearch.isFetching;
  const isSalesInvoicesLoading =
    currentLevel.type === 'sales' && salesInvoicesQuery.isFetching;

  const isFetchingVisibleResults =
    (currentLevel.type === 'patients' && isUnifiedSearchLoading) ||
    (currentLevel.type === 'staff' && isUnifiedSearchLoading) ||
    isSalesInvoicesLoading ||
    (currentLevel.type === 'entityList' && isUnifiedSearchLoading) ||
    (isGlobalSearchVisible && isUnifiedSearchLoading);

  const isSearchTransitioning =
    (currentLevel.type === 'root' &&
      rootSearchValue !== effectiveRootSearch &&
      rootSearchValue.length > 0) ||
    (currentLevel.type === 'patients' &&
      patientsSearchValue !== debouncedPatientsSearch) ||
    (currentLevel.type === 'staff' &&
      staffSearchValue !== debouncedStaffSearch) ||
    (currentLevel.type === 'sales' &&
      salesSearchValue !== debouncedSalesSearch) ||
    (currentLevel.type === 'entityList' &&
      entityListSearchValue !== debouncedEntityListSearch);

  const hasActiveSearchQuery =
    (currentLevel.type === 'root' &&
      normalizeQuery(currentLevel.query).length > 0) ||
    (currentLevel.type === 'patients' &&
      normalizeQuery(currentLevel.query).length > 0) ||
    (currentLevel.type === 'staff' &&
      normalizeQuery(currentLevel.query).length > 0) ||
    (currentLevel.type === 'sales' &&
      normalizeQuery(currentLevel.query).length > 0) ||
    (currentLevel.type === 'entityList' &&
      normalizeQuery(currentLevel.query).length > 0);

  const retainedGroupsRef = useRef<{
    key: string;
    groups: CommandPaletteGroup[];
  } | null>(null);

  const isWaitingForSearchData =
    (isUnifiedSearchLoading && unifiedSearch.data === undefined) ||
    (isSalesInvoicesLoading && salesInvoicesQuery.data === undefined);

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
  const listScrollRestorationKey = `${currentLevelStackIndex}:${levelRetentionKey}:${currentLevel.query}`;
  const listScrollTop = levelScrollTopsRef.current[currentLevelStackIndex] ?? 0;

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

  const flatItemsRef = useRef(flatItems);
  flatItemsRef.current = flatItems;

  const subLevelItemIds = useMemo(
    () =>
      new Set(
        flatItems.filter((item) => !!item.onOpenSubLevel).map((item) => item.id)
      ),
    [flatItems]
  );

  useEffect(() => {
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        setEnterPressed(false);
      }
    };
    const releaseEnterGuard = () => setEnterPressed(false);

    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', releaseEnterGuard);

    return () => {
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', releaseEnterGuard);
    };
  }, [setEnterPressed]);

  const onSelectedIdChange = useCallback((selectedId: string | undefined) => {
    if (
      selectedId &&
      !flatItemsRef.current.some((item) => item.id === selectedId)
    ) {
      selectedIdRef.current = undefined;

      return;
    }

    selectedIdRef.current = selectedId;
  }, []);

  const onSelectedItemIntent = useCallback((selectedId: string | undefined) => {
    if (!selectedId || prefetchedItemIdsRef.current.has(selectedId)) {
      return;
    }

    const selected = flatItemsRef.current.find(
      (item) => item.id === selectedId
    );
    if (!selected) {
      return;
    }
    if (!selected.onPrefetch && selected.to !== '/reservations') {
      return;
    }

    prefetchedItemIdsRef.current.add(selectedId);
    selected.onPrefetch?.();
    if (selected.to === '/reservations') {
      void requestReservationsPageWarmMount();
    }
  }, []);

  useEffect(() => {
    if (!selectedIdRef.current) {
      return;
    }

    const exists = flatItems.some((item) => item.id === selectedIdRef.current);
    if (!exists) {
      selectedIdRef.current = undefined;
    }
  }, [flatItems]);

  const hasResults = groups.some((group) => group.items.length > 0);
  const hasRawResults = rawGroups.some((group) => group.items.length > 0);
  const isResolvingVisibleResults =
    isSearchTransitioning || isFetchingVisibleResults || isWaitingForSearchData;

  const isFetching = isUnifiedSearchLoading || isSalesInvoicesLoading;

  const isFetchingNextPage = false;

  const hasNextPage = false;

  const onSelectItem = useCallback(
    (item: CommandPaletteItem) => {
      if (item.onSelect) {
        if (item.closeOnSelect ?? true) {
          close();
        }
        item.onSelect();

        return;
      }

      if (!item.to) return;
      if (item.to === '/reservations') {
        void requestReservationsPageWarmMount();
      }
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
      if (event.key === 'Enter') {
        const selected = flatItemsRef.current.find(
          (item) => item.id === selectedIdRef.current
        );

        if (selected?.id.startsWith('invoice.')) {
          // Prevent the opening Enter from also submitting the payment dialog.
          setEnterPressed(true);
        }

        return;
      }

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
    [drillInKey, backKey, goBack, openSubLevel, setEnterPressed]
  );

  return {
    query: currentLevel.query,
    setQuery,
    groups,
    hasResults,
    hasRawResults,
    selectionRestoreKey: selectionRestore.key,
    selectionRestoreSelectedId: selectionRestore.selectedId,
    onSelectedIdChange,
    onSelectedItemIntent,
    subLevelItemIds,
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
    drillInKey,
    backKey,
    listScrollRestorationKey,
    listScrollTop,
    saveCurrentLevelScrollTop,
    onKeyDown
  };
}
