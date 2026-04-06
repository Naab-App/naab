import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import {
  CalendarCheckIcon,
  CalendarIcon,
  ChartLineUpIcon,
  GearIcon,
  IdentificationBadgeIcon,
  UserIcon
} from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { ENTITY_LIST_NAV_ITEMS } from '@/constants/core/command-palette';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import type { InvoiceTabFilter } from '@/hooks/pages/_app/sales/sales-table';

export interface CommandPalettePatientSummary {
  id: string;
  fullName: string;
  customId?: string | null;
}

export interface CommandPaletteStaffMemberSummary {
  id: string;
  user: {
    name: string;
    email: string;
  };
  role: string;
}

function applyItemLimit<T>(items: T[], limit?: number): T[] {
  if (typeof limit !== 'number') {
    return items;
  }

  return items.slice(0, limit);
}

function createOptionalSubLevelHandler<T>(
  item: T,
  onOpenSubLevel?: (value: T) => void
): (() => void) | undefined {
  if (!onOpenSubLevel) {
    return undefined;
  }

  return () => {
    onOpenSubLevel(item);
  };
}

interface BuildEntityItemsParams<T> {
  items: T[];
  idPrefix: string;
  limit?: number;
  icon: CommandPaletteItem['icon'];
  onSelect: (item: T) => void;
  onOpenSubLevel?: (item: T) => void;
  getItemId: (item: T) => string;
  getLabel: (item: T) => string;
  getKeywords: (item: T) => string[];
}

function buildEntityItems<T>(
  params: BuildEntityItemsParams<T>
): CommandPaletteItem[] {
  const data = applyItemLimit(params.items, params.limit);

  return data.map((item) => ({
    id: `${params.idPrefix}.${params.getItemId(item)}`,
    labelKey: params.getLabel(item),
    icon: params.icon,
    keywords: params.getKeywords(item),
    onSelect: () => {
      params.onSelect(item);
    },
    onOpenSubLevel: createOptionalSubLevelHandler(item, params.onOpenSubLevel)
  }));
}

export function getCommandPaletteBreadcrumb(
  currentLevel: CommandPaletteLevelState,
  t: TFunction
): string[] | null {
  switch (currentLevel.type) {
    case 'patients':
      return [t('commandPalette.items.patients')];
    case 'patientTabs':
      return [t('commandPalette.items.patients'), currentLevel.patientName];
    case 'settings':
      return [t('commandPalette.items.settings')];
    case 'sales':
      return [t('commandPalette.items.sales')];
    case 'staff':
      return [t('commandPalette.items.staff')];
    case 'entityList': {
      const navItem = ENTITY_LIST_NAV_ITEMS.find(
        (item) => item.entityType === currentLevel.entityType
      );
      if (navItem) {
        return [t(navItem.labelKey)];
      }

      return null;
    }
    default:
      return null;
  }
}

interface BuildPatientItemsParams {
  patients: CommandPalettePatientSummary[];
  idPrefix: string;
  limit?: number;
  onSelect: (patient: CommandPalettePatientSummary) => void;
  onOpenSubLevel?: (patient: CommandPalettePatientSummary) => void;
}

export function buildPatientItems(
  params: BuildPatientItemsParams
): CommandPaletteItem[] {
  return buildEntityItems({
    items: params.patients,
    idPrefix: params.idPrefix,
    limit: params.limit,
    icon: UserIcon,
    onSelect: params.onSelect,
    onOpenSubLevel: params.onOpenSubLevel,
    getItemId: (patient) => patient.id,
    getLabel: (patient) => patient.fullName,
    getKeywords: (patient) => {
      return [patient.fullName, patient.customId ?? ''];
    }
  });
}

interface BuildStaffItemsParams {
  staffMembers: CommandPaletteStaffMemberSummary[];
  idPrefix: string;
  limit?: number;
  onSelect: (member: CommandPaletteStaffMemberSummary) => void;
}

export function buildStaffItems(
  params: BuildStaffItemsParams
): CommandPaletteItem[] {
  return buildEntityItems({
    items: params.staffMembers,
    idPrefix: params.idPrefix,
    limit: params.limit,
    icon: IdentificationBadgeIcon,
    onSelect: params.onSelect,
    getItemId: (member) => member.id,
    getLabel: (member) => member.user.name,
    getKeywords: (member) => [member.user.name, member.user.email, member.role]
  });
}

interface TabCommandPaletteConfig<TTab extends string> {
  idPrefix: string;
  tabs: Array<{ tab: TTab; labelKey: string }>;
  icon: CommandPaletteItem['icon'];
  onSelectTab: (tab: TTab) => void;
}

function buildTabCommandPaletteItems<TTab extends string>(
  config: TabCommandPaletteConfig<TTab>
): CommandPaletteItem[] {
  return config.tabs.map((tabItem) => ({
    id: `${config.idPrefix}.${tabItem.tab}`,
    labelKey: tabItem.labelKey,
    icon: config.icon,
    onSelect: () => {
      config.onSelectTab(tabItem.tab);
    }
  }));
}

export function buildSettingsItems(
  onSelectTab: (tab: SettingsTab) => void,
  canAccessBilling: boolean
): CommandPaletteItem[] {
  const tabs: Array<{ tab: SettingsTab; labelKey: string }> = [
    { tab: 'profile', labelKey: 'settings.tabs.profile' },
    { tab: 'appearance', labelKey: 'settings.tabs.appearance' },
    { tab: 'notifications', labelKey: 'settings.tabs.notifications' },
    { tab: 'security', labelKey: 'settings.tabs.security' },
    ...(canAccessBilling
      ? [{ tab: 'billing' as const, labelKey: 'settings.tabs.billing' }]
      : [])
  ];

  return buildTabCommandPaletteItems({
    idPrefix: 'settings',
    tabs,
    icon: GearIcon,
    onSelectTab
  });
}

export function buildSalesItems(
  onSelectTab: (tab: InvoiceTabFilter) => void
): CommandPaletteItem[] {
  const tabs: Array<{ tab: InvoiceTabFilter; labelKey: string }> = [
    { tab: 'all', labelKey: 'sales.tabs.all' },
    { tab: 'pending', labelKey: 'sales.tabs.pending' },
    { tab: 'partial', labelKey: 'sales.tabs.partial' },
    { tab: 'paid', labelKey: 'sales.tabs.paid' },
    { tab: 'overdue', labelKey: 'sales.tabs.overdue' }
  ];

  return buildTabCommandPaletteItems({
    idPrefix: 'sales',
    tabs,
    icon: ChartLineUpIcon,
    onSelectTab
  });
}

export function buildPatientTabsItems(params: {
  patientId: string;
  onSelectTab: (tab: PatientDetailTab) => void;
}): CommandPaletteItem[] {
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
      tab: 'teeth-diagram',
      labelKey: 'patientDetail.tabs.teethDiagram',
      icon: CalendarCheckIcon
    },
    {
      tab: 'visit-history',
      labelKey: 'patientDetail.tabs.visitHistory',
      icon: CalendarIcon
    },
    {
      tab: 'invoices',
      labelKey: 'patientDetail.tabs.invoices',
      icon: ChartLineUpIcon
    }
  ];

  return tabs.map((tabItem) => ({
    id: `patientTabs.${params.patientId}.${tabItem.tab}`,
    labelKey: tabItem.labelKey,
    icon: tabItem.icon,
    onSelect: () => {
      params.onSelectTab(tabItem.tab);
    }
  }));
}
