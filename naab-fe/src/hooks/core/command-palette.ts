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
import {
  type CommandPaletteUnifiedEntitySearchEntityBucket,
  type CommandPaletteUnifiedEntitySearchQueryParams,
  commandPalette
} from '@/lib/convex/data/command-palette';
import { queries as commandPaletteQueries } from '@/lib/convex/data/command-palette/queries';
import type { CommandPaletteUnifiedEntitySearchResponse } from '@/lib/convex/data/command-palette/types';
import {
  type GetInvoicesQueryParams,
  type InvoiceListItem,
  hooks as invoiceHooks
} from '@/lib/convex/data/invoices';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import type { InvoiceListResponse } from '@/lib/convex/data/invoices/types';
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
} from '@/utils/core/command-palette/filter';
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
} from '@/utils/core/command-palette/item-builders';

export type CommandPaletteHook = ReturnType<typeof useCommandPalette>;

const ROOT_LEVEL: CommandPaletteRootLevel = {
  type: 'root',
  query: ''
};

const MIN_SEARCH_LENGTH = 1;
const GLOBAL_SEARCH_LIMIT = 5;
const DRILLDOWN_SEARCH_LIMIT = 200;
const NESTED_STEP_PREFETCH_STALE_TIME_MS = 30_000;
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

const SEARCHABLE_LEVEL_TYPES = new Set<CommandPaletteLevelState['type']>([
  'root',
  'patients',
  'staff',
  'sales',
  'entityList'
]);

function getLevelSearchValue(
  currentLevel: CommandPaletteLevelState,
  levelType: CommandPaletteLevelState['type']
): string {
  return currentLevel.type === levelType ? stripQuery(currentLevel.query) : '';
}

function useDebouncedLevelSearch(
  level: CommandPaletteLevelState,
  readValue: (currentLevel: CommandPaletteLevelState) => string,
  debounceMs: number = SEARCH_INPUT_DEBOUNCE_MS
) {
  const value = readValue(level);
  const debounced = useDebounce(value, debounceMs);

  return { value, debounced };
}

function singleGroup(
  id: string,
  labelKey: string,
  items: CommandPaletteItem[],
  filter?: { query: string; t: CommandPaletteTranslate }
): CommandPaletteGroup[] {
  const groups: CommandPaletteGroup[] = [{ id, labelKey, items }];

  return filter
    ? filterGroups({ groups, query: filter.query, t: filter.t })
    : groups;
}

function buildEntitySearchItems(options: {
  entityType: EntityActionType;
  items: { id: string; name: string }[];
  idPrefix: string;
  navItem: (typeof ENTITY_LIST_NAV_ITEMS)[number];
  entityActionsByType: Record<
    EntityActionType,
    ReturnType<typeof useEntityActions>
  >;
  language: string;
  t: CommandPaletteTranslate;
}): CommandPaletteItem[] {
  return options.items.map((item) => {
    const reportItem =
      options.entityType === 'reports'
        ? formatReportExportCommandPaletteItem({
            name: item.name,
            language: options.language,
            t: options.t
          })
        : null;

    return {
      id: `${options.idPrefix}.${item.id}`,
      labelKey: reportItem?.label ?? item.name,
      icon: options.navItem.icon,
      keywords: reportItem?.keywords ?? [item.name],
      onSelect: () =>
        options.entityActionsByType[options.entityType].click(item)
    };
  });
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
  const levelScrollTopsRef = useRef<number[]>([0]);
  const currentLevelStackIndexRef = useRef(currentLevelStackIndex);
  currentLevelStackIndexRef.current = currentLevelStackIndex;

  useEffect(() => {
    autoOpenBypassConsumedRef.current = false;
    if (!isOpen) {
      return;
    }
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

  const levelNavigators = useMemo(
    () => ({
      patients: () => pushLevel({ type: 'patients', query: '' }),
      settings: () => pushLevel({ type: 'settings', query: '' }),
      sales: () => pushLevel({ type: 'sales', query: '' }),
      staff: () => pushLevel({ type: 'staff', query: '' }),
      entityList: (entityType: EntityActionType) =>
        pushLevel({ type: 'entityList', entityType, query: '' })
    }),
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

  const { value: patientsSearchValue, debounced: debouncedPatientsSearch } =
    useDebouncedLevelSearch(currentLevel, (level) =>
      getLevelSearchValue(level, 'patients')
    );
  const { value: staffSearchValue, debounced: debouncedStaffSearch } =
    useDebouncedLevelSearch(currentLevel, (level) =>
      getLevelSearchValue(level, 'staff')
    );
  const { value: salesSearchValue, debounced: debouncedSalesSearch } =
    useDebouncedLevelSearch(currentLevel, (level) =>
      getLevelSearchValue(level, 'sales')
    );
  const { value: entityListSearchValue, debounced: debouncedEntityListSearch } =
    useDebouncedLevelSearch(currentLevel, (level) =>
      level.type === 'entityList' ? stripQuery(level.query) : ''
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
  const unifiedData = unifiedSearch.data as
    | CommandPaletteUnifiedEntitySearchResponse
    | undefined;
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

  const buildPatientsCommandItems = useCallback(
    (
      patients: CommandPalettePatientSummary[],
      idPrefix: string,
      limit?: number
    ) =>
      buildPatientItems({
        patients,
        idPrefix,
        limit,
        onSelect: (patient) => navigateToPatient(patient.id),
        onOpenSubLevel: (patient) =>
          openPatientTabsLevel({
            patientId: patient.id,
            patientName: patient.fullName
          })
      }),
    [navigateToPatient, openPatientTabsLevel]
  );

  const patientsGroupItems = useMemo<CommandPaletteItem[]>(
    () =>
      patientsData.length
        ? buildPatientsCommandItems(patientsData, 'patient')
        : [],
    [buildPatientsCommandItems, patientsData]
  );

  const globalPatientsItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }

    const globalPatientRows = unifiedData?.patients ?? [];

    return globalPatientRows.length
      ? buildPatientsCommandItems(
          globalPatientRows,
          'globalSearch.patient',
          GLOBAL_SEARCH_LIMIT
        )
      : [];
  }, [
    buildPatientsCommandItems,
    canShowGlobalSearch,
    currentLevel.type,
    unifiedData?.patients
  ]);

  const staffMembers: CommandPaletteStaffMemberSummary[] =
    currentLevel.type === 'staff' ? (unifiedData?.staff ?? []) : [];

  const buildStaffCommandItems = useCallback(
    (
      members: CommandPaletteStaffMemberSummary[],
      idPrefix: string,
      limit?: number
    ) =>
      buildStaffItems({
        staffMembers: members,
        idPrefix,
        limit,
        onSelect: (member) => navigateToStaffMember(member.id)
      }),
    [navigateToStaffMember]
  );

  const staffGroupItems = useMemo<CommandPaletteItem[]>(
    () =>
      currentLevel.type === 'staff' && staffMembers.length
        ? buildStaffCommandItems(staffMembers, 'staff')
        : [],
    [buildStaffCommandItems, currentLevel.type, staffMembers]
  );

  const globalStaffItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }

    const globalStaffRows = unifiedData?.staff ?? [];

    return globalStaffRows.length
      ? buildStaffCommandItems(
          globalStaffRows,
          'globalSearch.staff',
          GLOBAL_SEARCH_LIMIT
        )
      : [];
  }, [
    buildStaffCommandItems,
    canShowGlobalSearch,
    currentLevel.type,
    unifiedData?.staff
  ]);

  const entityListItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'entityList' || !entityListBucket) {
      return [];
    }

    const navItem = ENTITY_LIST_NAV_ITEMS.find(
      (entry) => entry.entityType === currentLevel.entityType
    );
    if (!navItem) {
      return [];
    }

    return buildEntitySearchItems({
      entityType: currentLevel.entityType,
      items: unifiedData?.[entityListBucket] ?? [],
      idPrefix: currentLevel.entityType,
      navItem,
      entityActionsByType,
      language: i18n.language,
      t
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
        (entry) => entry.entityType === entityType
      );
      const items = unifiedData[bucket] as { id: string; name: string }[];
      if (!navItem || items.length === 0) {
        return [];
      }

      return [
        {
          id: `globalSearch.${entityType}`,
          labelKey: navItem.groupLabelKey,
          items: buildEntitySearchItems({
            entityType,
            items,
            idPrefix: `globalSearch.${entityType}`,
            navItem,
            entityActionsByType,
            language: i18n.language,
            t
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
        { canAccessBilling: canAccessBillingSettings }
      ),
    [canAccessBillingSettings, close, router]
  );

  const settingsGroupItems = useMemo<CommandPaletteItem[]>(
    () => (currentLevel.type === 'settings' ? allSettingsItems : []),
    [currentLevel.type, allSettingsItems]
  );

  const salesInvoices: InvoiceListItem[] =
    currentLevel.type === 'sales'
      ? ((salesInvoicesQuery.data as InvoiceListResponse | undefined)?.data ??
        [])
      : [];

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

  const deepSearchConfigs = useMemo<DeepSearchConfig[]>(
    () => [
      {
        route: 'settings',
        parentLabelKey: 'commandPalette.items.settings',
        items: allSettingsItems
      }
    ],
    [allSettingsItems]
  );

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
    const subLevelByItemId: Record<string, () => void> = {
      'navigation.patients': levelNavigators.patients,
      'navigation.settings': levelNavigators.settings,
      'navigation.sales': levelNavigators.sales,
      'navigation.staff': levelNavigators.staff,
      ...Object.fromEntries(
        ENTITY_LIST_NAV_ITEMS.map((entry) => [
          entry.id,
          () => levelNavigators.entityList(entry.entityType)
        ])
      )
    };

    return COMMAND_PALETTE_GROUPS.map((group) => {
      const filteredItems = group.items
        .filter(
          (item) =>
            !item.permissionRequirement ||
            (permissions.isPermissionsReady &&
              permissions.canAccess(item.permissionRequirement))
        )
        .map((item) => {
          return item.id in subLevelByItemId
            ? { ...item, onOpenSubLevel: subLevelByItemId[item.id] }
            : item;
        })
        .sort((a, b) => {
          const aIsDashboard = a.id === 'navigation.dashboard';
          const bIsDashboard = b.id === 'navigation.dashboard';
          if (aIsDashboard !== bIsDashboard) {
            return aIsDashboard ? -1 : 1;
          }

          const aHasSecondStep = !!a.onOpenSubLevel;
          const bHasSecondStep = !!b.onOpenSubLevel;
          if (aHasSecondStep !== bHasSecondStep) {
            return aHasSecondStep ? -1 : 1;
          }

          return 0;
        });

      return { ...group, items: filteredItems };
    }).filter((group) => group.items.length > 0);
  }, [levelNavigators, permissions.canAccess, permissions.isPermissionsReady]);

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
        return singleGroup(
          'patients',
          'commandPalette.groups.patients',
          patientsGroupItems
        );
      case 'patientTabs':
        return singleGroup(
          'patientTabs',
          'commandPalette.groups.patientTabs',
          patientTabsGroupItems,
          { query: currentLevel.query, t }
        );
      case 'settings':
        return singleGroup(
          'settings',
          'commandPalette.groups.settings',
          settingsGroupItems,
          { query: currentLevel.query, t }
        );
      case 'sales':
        return singleGroup(
          'sales',
          'commandPalette.groups.sales',
          salesGroupItems,
          { query: currentLevel.query, t }
        );
      case 'staff':
        return singleGroup(
          'staff',
          'commandPalette.groups.staff',
          staffGroupItems
        );
      case 'entityList': {
        const navItem = ENTITY_LIST_NAV_ITEMS.find(
          (entry) => entry.entityType === currentLevel.entityType
        );

        return singleGroup(
          `entityList.${currentLevel.entityType}`,
          navItem?.groupLabelKey ?? 'commandPalette.groups.navigation',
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

  const isUnifiedSearchVisible =
    isGlobalSearchVisible ||
    currentLevel.type === 'patients' ||
    currentLevel.type === 'staff' ||
    currentLevel.type === 'entityList';
  const isFetchingVisibleResults =
    (isUnifiedSearchLoading && isUnifiedSearchVisible) ||
    isSalesInvoicesLoading;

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
    SEARCHABLE_LEVEL_TYPES.has(currentLevel.type) &&
    normalizeQuery(currentLevel.query).length > 0;

  const retainedGroupsByLevelRef = useRef(
    new Map<string, CommandPaletteGroup[]>()
  );

  const levelRetentionKey =
    currentLevel.type === 'patientTabs'
      ? `patientTabs:${currentLevel.patientId}`
      : currentLevel.type === 'entityList'
        ? `entityList:${currentLevel.entityType}`
        : currentLevel.type;

  const isWaitingForSearchData =
    (isUnifiedSearchLoading && unifiedSearch.data === undefined) ||
    (isSalesInvoicesLoading && salesInvoicesQuery.data === undefined);

  const shouldKeepPreviousResults =
    hasActiveSearchQuery &&
    retainedGroupsByLevelRef.current.has(levelRetentionKey) &&
    (isSearchTransitioning ||
      isFetchingVisibleResults ||
      isWaitingForSearchData);
  const shouldUpdateRetainedGroups =
    !isSearchTransitioning &&
    !isFetchingVisibleResults &&
    !isWaitingForSearchData;

  const listScrollRestorationKey = `${currentLevelStackIndex}:${levelRetentionKey}:${currentLevel.query}`;
  const listScrollTop = levelScrollTopsRef.current[currentLevelStackIndex] ?? 0;

  useEffect(() => {
    if (!shouldUpdateRetainedGroups) {
      return;
    }
    retainedGroupsByLevelRef.current.set(levelRetentionKey, rawGroups);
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

    const retained = retainedGroupsByLevelRef.current.get(levelRetentionKey);

    return retained ?? rawGroups;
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

  const prefetchUnifiedSearchBucket = useCallback(
    (bucket: UnifiedSearchBucket) => {
      void queryClient
        .prefetchQuery({
          ...commandPaletteQueries.unifiedEntitySearch({
            search: '',
            limitPerGroup: DRILLDOWN_SEARCH_LIMIT,
            buckets: [bucket]
          }),
          staleTime: NESTED_STEP_PREFETCH_STALE_TIME_MS
        })
        .catch(() => undefined);
    },
    [queryClient]
  );

  const prefetchNestedStepData = useCallback(
    (item: CommandPaletteItem | undefined) => {
      if (!item?.onOpenSubLevel) {
        return;
      }

      if (item.id === 'navigation.patients') {
        prefetchUnifiedSearchBucket('patients');

        return;
      }

      if (item.id === 'navigation.staff') {
        prefetchUnifiedSearchBucket('staff');

        return;
      }

      if (item.id === 'navigation.sales') {
        void queryClient
          .prefetchQuery({
            ...invoiceQueries.list({ limit: DRILLDOWN_SEARCH_LIMIT }),
            staleTime: NESTED_STEP_PREFETCH_STALE_TIME_MS
          })
          .catch(() => undefined);

        return;
      }

      const entityNavItem = ENTITY_LIST_NAV_ITEMS.find(
        (entry) => entry.id === item.id
      );
      if (entityNavItem) {
        prefetchUnifiedSearchBucket(
          ENTITY_SEARCH_BUCKETS[entityNavItem.entityType]
        );
      }
    },
    [prefetchUnifiedSearchBucket, queryClient]
  );

  const onItemIntent = useCallback(
    (itemId: string | undefined) => {
      const item = flatItemsRef.current.find((row) => row.id === itemId);
      prefetchNestedStepData(item);
    },
    [prefetchNestedStepData]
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

  const onSelectedItemIntent = useCallback(
    (selectedId: string | undefined) => {
      const items = flatItemsRef.current;
      const selectedIndex = items.findIndex((item) => item.id === selectedId);

      if (selectedIndex === -1) {
        return;
      }

      const likelyNextItems = [
        items[selectedIndex],
        items[selectedIndex - 1],
        items[selectedIndex + 1]
      ];

      likelyNextItems.forEach((item) => {
        if (item) {
          prefetchNestedStepData(item);
        }
      });
    },
    [prefetchNestedStepData]
  );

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
    onItemIntent,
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
