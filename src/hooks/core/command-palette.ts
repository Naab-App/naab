import {
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useState
} from 'react';

import type { SettingsTab } from '@/@types/pages/_app/settings';
import { clinics as clinicsApi } from '@/api/clinics';
import { dentists as dentistsApi } from '@/api/dentists';
import { patients as patientsApi } from '@/api/patients';
import {
  CalendarCheckIcon,
  CalendarIcon,
  ChartLineUpIcon,
  GearIcon,
  IdentificationBadgeIcon,
  StethoscopeIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import type {
  CommandPaletteGroup,
  CommandPaletteItem
} from '@/constants/core/command-palette';
import { COMMAND_PALETTE_GROUPS } from '@/constants/core/command-palette';
import {
  PERMISSIONS,
  getRoutePermission
} from '@/constants/core/route-permissions';
import { useDebounce, usePermissions } from '@/hooks/common';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import type { InvoiceTabFilter } from '@/hooks/pages/_app/sales/sales-table';
import { useDialogsStore } from '@/stores/dialogs';

export type CommandPaletteHook = ReturnType<typeof useCommandPalette>;

type CommandPaletteLevelType =
  | 'root'
  | 'patients'
  | 'patientTabs'
  | 'dentists'
  | 'dentistActions'
  | 'settings'
  | 'sales'
  | 'staff';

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

interface CommandPaletteStaffLevel extends CommandPaletteLevelBase {
  type: 'staff';
}

type CommandPaletteLevelState =
  | CommandPaletteRootLevel
  | CommandPalettePatientsLevel
  | CommandPalettePatientTabsLevel
  | CommandPaletteDentistsLevel
  | CommandPaletteDentistActionsLevel
  | CommandPaletteSettingsLevel
  | CommandPaletteSalesLevel
  | CommandPaletteStaffLevel;

const ROOT_LEVEL: CommandPaletteRootLevel = {
  type: 'root',
  query: '',
  selectedId: undefined
};

const MIN_SEARCH_LENGTH = 2;
const DEBOUNCE_DELAY = 150;

type DeepSearchRoute = 'settings' | 'sales';

interface DeepSearchConfig {
  route: DeepSearchRoute;
  parentLabelKey: string;
  items: CommandPaletteItem[];
}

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
        const itemLabel = params.t(item.labelKey as never);
        results.push({
          ...item,
          id: `deepSearch.${item.id}`,
          labelKey: `${parentLabel} › ${itemLabel}`,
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
  const { hasPermission, isPermissionsReady } = usePermissions();

  const closeDialog = useDialogsStore((state) => state.close);
  const isOpen = useDialogsStore((state) => state.isOpen('commandPalette'));

  const close = useCallback(() => closeDialog('commandPalette'), [closeDialog]);

  const [levelStack, setLevelStack] = useState<CommandPaletteLevelState[]>([
    ROOT_LEVEL
  ]);

  const currentLevel = levelStack[levelStack.length - 1] ?? ROOT_LEVEL;

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setLevelStack([ROOT_LEVEL]);
  }, [isOpen]);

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
  const shouldGlobalSearch = debouncedRootSearch.length >= MIN_SEARCH_LENGTH;
  const canShowGlobalSearch =
    rootSearchValue.length >= MIN_SEARCH_LENGTH && shouldGlobalSearch;

  const patientsSearchQuery =
    currentLevel.type === 'patients'
      ? debouncedPatientsSearch.length
        ? debouncedPatientsSearch
        : undefined
      : shouldGlobalSearch
        ? debouncedRootSearch
        : undefined;

  const patientsSummaryQuery = patientsApi.useInfinitePatientsSummary(
    patientsSearchQuery ?? '',
    { enabled: currentLevel.type === 'patients' || shouldGlobalSearch }
  );

  const dentistsSearchQuery =
    currentLevel.type === 'dentists'
      ? debouncedDentistsSearch.length
        ? debouncedDentistsSearch
        : undefined
      : shouldGlobalSearch
        ? debouncedRootSearch
        : undefined;

  const dentistsSummaryQuery = dentistsApi.useInfiniteDentistsSummary(
    dentistsSearchQuery ?? '',
    { enabled: currentLevel.type === 'dentists' || shouldGlobalSearch }
  );

  const staffQuery = clinicsApi.useListClinicStaff(undefined, {
    enabled: shouldGlobalSearch || currentLevel.type === 'staff'
  });

  const breadcrumb = useMemo(() => {
    switch (currentLevel.type) {
      case 'patients':
        return t('commandPalette.items.patients');
      case 'patientTabs':
        return `${t('commandPalette.items.patients')} › ${currentLevel.patientName}`;
      case 'dentists':
        return t('commandPalette.items.dentists');
      case 'dentistActions':
        return `${t('commandPalette.items.dentists')} › ${currentLevel.dentistName}`;
      case 'settings':
        return t('commandPalette.items.settings');
      case 'sales':
        return t('commandPalette.items.sales');
      case 'staff':
        return t('commandPalette.items.staff');
      default:
        return null;
    }
  }, [currentLevel, t]);

  const patientsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    const patientsData = patientsSummaryQuery.data?.pages.flatMap(
      (page) => page.data
    );
    if (!patientsData?.length) {
      return [];
    }

    return patientsData.map((patient) => {
      const patientName = `${patient.firstName} ${patient.lastName}`;
      return {
        id: `patient.${patient.id}`,
        labelKey: patientName,
        icon: UserIcon,
        keywords: [patient.firstName, patient.lastName, patient.customId ?? ''],
        onSelect: () => {
          close();
          router.navigate({
            to: '/patients_/$patientId',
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
  }, [patientsSummaryQuery.data, close, router, openPatientTabsLevel]);

  const globalPatientsItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }
    if (!hasPermission(PERMISSIONS.PATIENTS_READ)) {
      return [];
    }
    const patientsData = patientsSummaryQuery.data?.pages.flatMap(
      (page) => page.data
    );
    if (!patientsData?.length) {
      return [];
    }

    return patientsData.slice(0, 5).map((patient) => {
      const patientName = `${patient.firstName} ${patient.lastName}`;
      return {
        id: `globalSearch.patient.${patient.id}`,
        labelKey: patientName,
        icon: UserIcon,
        keywords: [patient.firstName, patient.lastName, patient.customId ?? ''],
        onSelect: () => {
          close();
          router.navigate({
            to: '/patients_/$patientId',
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
    hasPermission,
    patientsSummaryQuery.data,
    close,
    router,
    openPatientTabsLevel
  ]);

  const dentistsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    const dentistsData = dentistsSummaryQuery.data?.pages.flatMap(
      (page) => page.data
    );
    if (!dentistsData?.length) {
      return [];
    }

    return dentistsData.map((dentist) => {
      const dentistName = dentist.user.name;
      return {
        id: `dentist.${dentist.id}`,
        labelKey: dentistName,
        icon: StethoscopeIcon,
        keywords: [dentistName],
        onSelect: () => {
          close();
          router.navigate({
            to: '/dentists/$dentistId',
            params: { dentistId: dentist.id }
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
  }, [dentistsSummaryQuery.data, close, router, openDentistActionsLevel]);

  const globalDentistsItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }
    if (!hasPermission(PERMISSIONS.DENTISTS_READ)) {
      return [];
    }
    const dentistsData = dentistsSummaryQuery.data?.pages.flatMap(
      (page) => page.data
    );
    if (!dentistsData?.length) {
      return [];
    }

    return dentistsData.slice(0, 5).map((dentist) => {
      const dentistName = dentist.user.name;
      return {
        id: `globalSearch.dentist.${dentist.id}`,
        labelKey: dentistName,
        icon: StethoscopeIcon,
        keywords: [dentistName],
        onSelect: () => {
          close();
          router.navigate({
            to: '/dentists/$dentistId',
            params: { dentistId: dentist.id }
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
    hasPermission,
    dentistsSummaryQuery.data,
    close,
    router,
    openDentistActionsLevel
  ]);

  const staffGroupItems = useMemo<CommandPaletteItem[]>(() => {
    const members = staffQuery.data?.members;
    if (!members?.length) {
      return [];
    }

    if (currentLevel.type === 'staff') {
      const normalized = normalizeQuery(currentLevel.query);
      const filteredMembers = normalized.length
        ? members.filter((member) => {
            const searchText = normalizeQuery(
              [member.user.name, member.user.email, member.role].join(' ')
            );
            return searchText.includes(normalized);
          })
        : members;

      return filteredMembers.map((member) => ({
        id: `staff.${member.id}`,
        labelKey: member.user.name,
        icon: IdentificationBadgeIcon,
        keywords: [member.user.name, member.user.email, member.role],
        onSelect: () => {
          close();
          router.navigate({
            to: '/staff',
            search: { memberId: member.id }
          });
        }
      }));
    }

    return [];
  }, [currentLevel, staffQuery.data, close, router]);

  const globalStaffItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) {
      return [];
    }
    if (!hasPermission(PERMISSIONS.STAFF_READ)) {
      return [];
    }
    const members = staffQuery.data?.members;
    if (!members?.length) {
      return [];
    }

    const normalized = normalizeQuery(debouncedRootSearch);
    const filteredMembers = members.filter((member) => {
      const searchText = normalizeQuery(
        [member.user.name, member.user.email, member.role].join(' ')
      );
      return searchText.includes(normalized);
    });

    return filteredMembers.slice(0, 5).map((member) => ({
      id: `globalSearch.staff.${member.id}`,
      labelKey: member.user.name,
      icon: IdentificationBadgeIcon,
      keywords: [member.user.name, member.user.email, member.role],
      onSelect: () => {
        close();
        router.navigate({
          to: '/staff',
          search: { memberId: member.id }
        });
      }
    }));
  }, [
    currentLevel.type,
    canShowGlobalSearch,
    hasPermission,
    staffQuery.data,
    debouncedRootSearch,
    close,
    router
  ]);

  const allSettingsItems = useMemo<CommandPaletteItem[]>(() => {
    const tabs: Array<{ tab: SettingsTab; labelKey: string }> = [
      { tab: 'profile', labelKey: 'settings.tabs.profile' },
      { tab: 'appearance', labelKey: 'settings.tabs.appearance' },
      { tab: 'notifications', labelKey: 'settings.tabs.notifications' },
      { tab: 'security', labelKey: 'settings.tabs.security' },
      { tab: 'billing', labelKey: 'settings.tabs.billing' }
    ];

    return tabs.map((tabItem) => ({
      id: `settings.${tabItem.tab}`,
      labelKey: tabItem.labelKey,
      icon: GearIcon,
      onSelect: () => {
        close();
        router.navigate({
          to: '/settings',
          search: { tab: tabItem.tab }
        });
      }
    }));
  }, [close, router]);

  const settingsGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'settings') {
      return [];
    }
    return allSettingsItems;
  }, [currentLevel.type, allSettingsItems]);

  const allSalesItems = useMemo<CommandPaletteItem[]>(() => {
    const tabs: Array<{ tab: InvoiceTabFilter; labelKey: string }> = [
      { tab: 'all', labelKey: 'sales.tabs.all' },
      { tab: 'pending', labelKey: 'sales.tabs.pending' },
      { tab: 'partial', labelKey: 'sales.tabs.partial' },
      { tab: 'paid', labelKey: 'sales.tabs.paid' },
      { tab: 'overdue', labelKey: 'sales.tabs.overdue' }
    ];

    return tabs.map((tabItem) => ({
      id: `sales.${tabItem.tab}`,
      labelKey: tabItem.labelKey,
      icon: ChartLineUpIcon,
      onSelect: () => {
        close();
        router.navigate({
          to: '/sales',
          search: { tab: tabItem.tab }
        });
      }
    }));
  }, [close, router]);

  const salesGroupItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'sales') {
      return [];
    }
    return allSalesItems;
  }, [currentLevel.type, allSalesItems]);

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
      },
      {
        tab: 'invoices',
        labelKey: 'patientDetail.tabs.invoices',
        icon: ChartLineUpIcon
      }
    ];

    return tabs.map((tabItem) => ({
      id: `patientTabs.${currentLevel.patientId}.${tabItem.tab}`,
      labelKey: tabItem.labelKey,
      icon: tabItem.icon,
      onSelect: () => {
        close();
        router.navigate({
          to: '/patients_/$patientId',
          params: { patientId: currentLevel.patientId },
          search: { tab: tabItem.tab }
        });
      }
    }));
  }, [currentLevel, close, router]);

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
          close();
          router.navigate({
            to: '/reservations',
            search: { dentistId }
          });
        }
      },
      {
        id: `dentistActions.${dentistId}.dentists`,
        labelKey: 'commandPalette.items.dentists',
        icon: StethoscopeIcon,
        onSelect: () => {
          close();
          router.navigate({ to: '/dentists' });
        }
      }
    ];

    return items;
  }, [currentLevel, close, router]);

  const augmentedRootGroups = useMemo<CommandPaletteGroup[]>(() => {
    if (!isPermissionsReady) {
      return [];
    }
    return COMMAND_PALETTE_GROUPS.map((group) => ({
      ...group,
      items: group.items
        .filter((item) => {
          if (!item.to) return true;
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
          if (item.id === 'navigation.staff') {
            return { ...item, onOpenSubLevel: openStaffLevel };
          }
          return item;
        })
    })).filter((group) => group.items.length > 0);
  }, [
    hasPermission,
    isPermissionsReady,
    openDentistsLevel,
    openPatientsLevel,
    openSalesLevel,
    openSettingsLevel,
    openStaffLevel
  ]);

  const groups = useMemo<CommandPaletteGroup[]>(() => {
    switch (currentLevel.type) {
      case 'root': {
        const filteredGroups = filterGroups({
          groups: augmentedRootGroups,
          query: currentLevel.query,
          t
        });

        if (currentLevel.query.trim().length > 0) {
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
      case 'staff':
        return [
          {
            id: 'staff',
            labelKey: 'commandPalette.groups.staff',
            items: staffGroupItems
          }
        ];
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
    [
      backKey,
      canGoBack,
      currentLevel.query.length,
      drillInKey,
      goBack,
      openSubLevel
    ]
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
