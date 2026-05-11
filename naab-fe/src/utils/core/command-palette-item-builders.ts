import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type {
  BuildEntityItemsParams,
  BuildPatientItemsParams,
  BuildStaffItemsParams,
  TabCommandPaletteConfig
} from '@/@types/core/utils/command-palette-item-builders';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import {
  CalendarCheckIcon,
  CalendarIcon,
  ChartLineUpIcon,
  GearIcon,
  IdentificationBadgeIcon,
  ReceiptIcon,
  UserIcon
} from '@phosphor-icons/react';
import type { TFunction } from 'i18next';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { ENTITY_LIST_NAV_ITEMS } from '@/constants/core/command-palette';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import type { InvoiceTabFilter } from '@/hooks/pages/_app/sales/sales-table';
import { formatCurrency } from '@/utils/common/currency';
import {
  formatDateLong,
  isArabicLocale,
  parseDateOnlyStringToLocalDate
} from '@/utils/common/date-format';
import { formatInvoiceDisplayId } from '@/utils/common/format-invoice-display';
import type { CommandPaletteTranslate } from '@/utils/core/command-palette';

export type {
  CommandPalettePatientSummary,
  CommandPaletteStaffMemberSummary
} from '@/@types/core/utils/command-palette-item-builders';

function applyItemLimit<T>(items: T[], limit?: number): T[] {
  return typeof limit === 'number' ? items.slice(0, limit) : items;
}

function createOptionalSubLevelHandler<T>(
  item: T,
  onOpenSubLevel?: (value: T) => void
): (() => void) | undefined {
  return onOpenSubLevel ? () => onOpenSubLevel(item) : undefined;
}

type ReportExportEntityType = 'payments' | 'invoices' | 'expenses';
type ReportExportFileFormat = 'csv' | 'xlsx';

const REPORT_EXPORT_ENTITY_TYPES = new Set<ReportExportEntityType>([
  'payments',
  'invoices',
  'expenses'
]);
const REPORT_EXPORT_FILE_FORMATS = new Set<ReportExportFileFormat>([
  'csv',
  'xlsx'
]);
const REPORT_EXPORT_FILE_NAME_PATTERN =
  /^(payments|invoices|expenses)-(\d{4}-\d{2}-\d{2})T\d{2}-\d{2}-\d{2}Z\.(csv|xlsx)$/i;
const REPORT_EXPORT_FALLBACK_LABEL_PATTERN =
  /^(payments|invoices|expenses)\s*-\s*(csv|xlsx)$/i;

interface ParsedReportExportLabel {
  entityType: ReportExportEntityType;
  format: ReportExportFileFormat;
  date?: Date;
}

function isReportExportEntityType(
  value: string
): value is ReportExportEntityType {
  return REPORT_EXPORT_ENTITY_TYPES.has(value as ReportExportEntityType);
}

function isReportExportFileFormat(
  value: string
): value is ReportExportFileFormat {
  return REPORT_EXPORT_FILE_FORMATS.has(value as ReportExportFileFormat);
}

function parseReportExportLabel(value: string): ParsedReportExportLabel | null {
  const trimmed = value.trim();
  const fileNameMatch = REPORT_EXPORT_FILE_NAME_PATTERN.exec(trimmed);
  const fallbackMatch =
    fileNameMatch ?? REPORT_EXPORT_FALLBACK_LABEL_PATTERN.exec(trimmed);

  if (!fallbackMatch) {
    return null;
  }

  const entityType = fallbackMatch[1].toLowerCase();
  const format = fallbackMatch[fileNameMatch ? 3 : 2].toLowerCase();
  if (
    !isReportExportEntityType(entityType) ||
    !isReportExportFileFormat(format)
  ) {
    return null;
  }

  const dateOnly = fileNameMatch?.[2];
  const date = dateOnly ? parseDateOnlyStringToLocalDate(dateOnly) : null;

  return {
    entityType,
    format,
    ...(date ? { date } : {})
  };
}

function buildReportExportTitle(params: {
  entityLabel: string;
  formatLabel: string;
  dateLabel?: string;
  language: string;
}): string {
  if (isArabicLocale(params.language)) {
    return params.dateLabel
      ? `تقرير ${params.entityLabel} لتاريخ ${params.dateLabel} (${params.formatLabel})`
      : `تقرير ${params.entityLabel} (${params.formatLabel})`;
  }

  return params.dateLabel
    ? `${params.entityLabel} report for ${params.dateLabel} (${params.formatLabel})`
    : `${params.entityLabel} report (${params.formatLabel})`;
}

export function formatReportExportCommandPaletteItem(params: {
  name: string;
  language: string;
  t: CommandPaletteTranslate;
}): { label: string; keywords: string[] } {
  const parsed = parseReportExportLabel(params.name);
  if (!parsed) {
    return {
      label: params.name,
      keywords: [params.name]
    };
  }

  const entityLabel = String(
    params.t(`reports.entityType.${parsed.entityType}`)
  );
  const formatLabel = String(params.t(`reports.format.${parsed.format}`));
  const dateLabel = parsed.date
    ? formatDateLong(params.language, parsed.date)
    : undefined;
  const label = buildReportExportTitle({
    entityLabel,
    formatLabel,
    dateLabel,
    language: params.language
  });

  return {
    label,
    keywords: [
      params.name,
      parsed.entityType,
      entityLabel,
      parsed.format,
      formatLabel,
      dateLabel ?? ''
    ].filter(Boolean)
  };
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
    getKeywords: (patient) => [patient.fullName, patient.customId ?? '']
  });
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

function buildTabCommandPaletteItems<TTab extends string>(
  config: TabCommandPaletteConfig<TTab>
): CommandPaletteItem[] {
  return config.tabs.map((tabItem) => ({
    id: `${config.idPrefix}.${tabItem.tab}`,
    labelKey: tabItem.labelKey,
    icon: config.icon,
    onSelect: () => {
      config.onSelectTab(tabItem.tab);
    },
    onPrefetch: config.onPrefetchTab
      ? () => config.onPrefetchTab?.(tabItem.tab)
      : undefined
  }));
}

export function buildSettingsItems(
  onSelectTab: (tab: SettingsTab) => void,
  onPrefetchTab?: (tab: SettingsTab) => void,
  options: { canAccessBilling?: boolean } = {}
): CommandPaletteItem[] {
  const canAccessBilling = options.canAccessBilling ?? true;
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
    onSelectTab,
    onPrefetchTab
  });
}

export function buildSalesItems(
  onSelectTab: (tab: InvoiceTabFilter) => void,
  onPrefetchTab?: (tab: InvoiceTabFilter) => void
): CommandPaletteItem[] {
  const tabs: Array<{ tab: InvoiceTabFilter; labelKey: string }> = [
    { tab: 'all', labelKey: 'sales.tabs.all' },
    { tab: 'pending', labelKey: 'sales.tabs.pending' },
    { tab: 'partial', labelKey: 'sales.tabs.partial' },
    { tab: 'paid', labelKey: 'sales.tabs.paid' }
  ];

  return buildTabCommandPaletteItems({
    idPrefix: 'sales',
    tabs,
    icon: ChartLineUpIcon,
    onSelectTab,
    onPrefetchTab
  });
}

export function buildInvoiceItems(params: {
  invoices: InvoiceListItem[];
  idPrefix: string;
  getStatusLabel: (status: InvoiceListItem['status']) => string;
  onSelect: (invoice: InvoiceListItem) => void;
  limit?: number;
}): CommandPaletteItem[] {
  const data = applyItemLimit(params.invoices, params.limit);

  return data.map((invoice) => {
    const patientName = invoice.patient?.fullName ?? '';
    const billingPatientName = invoice.billingPatient?.fullName ?? '';
    const statusLabel = params.getStatusLabel(invoice.status);
    const rawInvoiceNumber = String(invoice.invoiceNumber);
    const displayInvoiceNumber = formatInvoiceDisplayId(rawInvoiceNumber);
    const amount = formatCurrency(invoice.totalAmount);
    const labelParts = [
      displayInvoiceNumber,
      patientName,
      amount,
      statusLabel
    ].filter(Boolean);

    return {
      id: `${params.idPrefix}.${invoice.id}`,
      labelKey: labelParts.join(' · '),
      icon: ReceiptIcon,
      keywords: [
        rawInvoiceNumber,
        displayInvoiceNumber,
        invoice.title,
        patientName,
        billingPatientName,
        invoice.patient?.address ?? '',
        invoice.billingPatient?.address ?? '',
        invoice.status,
        statusLabel
      ],
      onSelect: () => {
        params.onSelect(invoice);
      }
    };
  });
}

export function buildPatientTabsItems(params: {
  patientId: string;
  onSelectTab: (tab: PatientDetailTab) => void;
  onPrefetchTab?: (tab: PatientDetailTab) => void;
  /**
   * When false, omits teeth-diagram and visit-history.
   * When undefined, includes all tabs (permissions not loaded).
   */
  clinicalTabsAllowed?: boolean;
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

  const visibleTabs =
    params.clinicalTabsAllowed === false
      ? tabs.filter(
          (row) => row.tab !== 'teeth-diagram' && row.tab !== 'visit-history'
        )
      : tabs;

  return visibleTabs.map((tabItem) => ({
    id: `patientTabs.${params.patientId}.${tabItem.tab}`,
    labelKey: tabItem.labelKey,
    icon: tabItem.icon,
    onSelect: () => {
      params.onSelectTab(tabItem.tab);
    },
    onPrefetch: params.onPrefetchTab
      ? () => params.onPrefetchTab?.(tabItem.tab)
      : undefined
  }));
}
