import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import {
  CalendarCheckIcon,
  CalendarIcon,
  ChartLineUpIcon,
  GearIcon,
  IdentificationBadgeIcon,
  StethoscopeIcon,
  UserIcon
} from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import type { InvoiceTabFilter } from '@/hooks/pages/_app/sales/sales-table';

export interface CommandPalettePatientSummary {
  id: string;
  firstName: string;
  lastName: string;
  customId?: string | null;
}

export interface CommandPaletteDentistSummary {
  id: string;
  user: {
    name: string;
  };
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
): string | null {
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
    getLabel: (patient) => `${patient.firstName} ${patient.lastName}`,
    getKeywords: (patient) => {
      return [patient.firstName, patient.lastName, patient.customId ?? ''];
    }
  });
}

interface BuildDentistItemsParams {
  dentists: CommandPaletteDentistSummary[];
  idPrefix: string;
  limit?: number;
  onSelect: (dentist: CommandPaletteDentistSummary) => void;
  onOpenSubLevel?: (dentist: CommandPaletteDentistSummary) => void;
}

export function buildDentistItems(
  params: BuildDentistItemsParams
): CommandPaletteItem[] {
  return buildEntityItems({
    items: params.dentists,
    idPrefix: params.idPrefix,
    limit: params.limit,
    icon: StethoscopeIcon,
    onSelect: params.onSelect,
    onOpenSubLevel: params.onOpenSubLevel,
    getItemId: (dentist) => dentist.id,
    getLabel: (dentist) => dentist.user.name,
    getKeywords: (dentist) => [dentist.user.name]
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
  onSelectTab: (tab: SettingsTab) => void
): CommandPaletteItem[] {
  const tabs: Array<{ tab: SettingsTab; labelKey: string }> = [
    { tab: 'profile', labelKey: 'settings.tabs.profile' },
    { tab: 'appearance', labelKey: 'settings.tabs.appearance' },
    { tab: 'notifications', labelKey: 'settings.tabs.notifications' },
    { tab: 'security', labelKey: 'settings.tabs.security' },
    { tab: 'billing', labelKey: 'settings.tabs.billing' }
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

export function buildDentistActionItems(params: {
  dentistId: string;
  onSelectReservations: (dentistId: string) => void;
  onSelectDentists: () => void;
}): CommandPaletteItem[] {
  return [
    {
      id: `dentistActions.${params.dentistId}.reservations`,
      labelKey: 'commandPalette.items.reservations',
      icon: CalendarCheckIcon,
      onSelect: () => {
        params.onSelectReservations(params.dentistId);
      }
    },
    {
      id: `dentistActions.${params.dentistId}.dentists`,
      labelKey: 'commandPalette.items.dentists',
      icon: StethoscopeIcon,
      onSelect: () => {
        params.onSelectDentists();
      }
    }
  ];
}
