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
  EXPORT_JOB_ENTITY_TYPES,
  EXPORT_JOB_FORMATS
} from '@naab/shared/clinical';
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
import { formatCurrency } from '@/utils/common/currency';
import {
  formatDateLong,
  isArabicLocale,
  parseDateOnlyStringToLocalDate
} from '@/utils/common/date-format';
import { formatInvoiceDisplayId } from '@naab/shared/invoice-display';
import type { CommandPaletteTranslate } from '@/utils/core/command-palette/filter';

export type {
  CommandPalettePatientSummary,
  CommandPaletteStaffMemberSummary
} from '@/@types/core/utils/command-palette-item-builders';

type ReportExportEntityType = (typeof EXPORT_JOB_ENTITY_TYPES)[number];
type ReportExportFileFormat = (typeof EXPORT_JOB_FORMATS)[number];

const REPORT_EXPORT_FILE_NAME_PATTERN =
  /^(payments|invoices|expenses)-(\d{4}-\d{2}-\d{2})T\d{2}-\d{2}-\d{2}Z\.(csv|xlsx)$/i;
const REPORT_EXPORT_FALLBACK_LABEL_PATTERN =
  /^(payments|invoices|expenses)\s*-\s*(csv|xlsx)$/i;

const PATIENT_DETAIL_TABS: Array<{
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

const CLINICAL_PATIENT_TABS = new Set<PatientDetailTab>([
  'teeth-diagram',
  'visit-history'
]);

function applyItemLimit<T>(items: T[], limit?: number): T[] {
  return typeof limit === 'number' ? items.slice(0, limit) : items;
}

function isReportExportEntityType(
  value: string
): value is ReportExportEntityType {
  return EXPORT_JOB_ENTITY_TYPES.includes(value as ReportExportEntityType);
}

function isReportExportFileFormat(
  value: string
): value is ReportExportFileFormat {
  return EXPORT_JOB_FORMATS.includes(value as ReportExportFileFormat);
}

function parseReportExportLabel(value: string): {
  entityType: ReportExportEntityType;
  format: ReportExportFileFormat;
  date?: Date;
} | null {
  const trimmed = value.trim();
  const fileNameMatch = REPORT_EXPORT_FILE_NAME_PATTERN.exec(trimmed);
  const match =
    fileNameMatch ?? REPORT_EXPORT_FALLBACK_LABEL_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }

  const entityType = match[1].toLowerCase();
  const format = (fileNameMatch ? match[3] : match[2]).toLowerCase();
  if (
    !isReportExportEntityType(entityType) ||
    !isReportExportFileFormat(format)
  ) {
    return null;
  }

  const dateOnly = fileNameMatch?.[2];
  const date = dateOnly
    ? parseDateOnlyStringToLocalDate(dateOnly) ?? undefined
    : undefined;

  return date ? { entityType, format, date } : { entityType, format };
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
    return { label: params.name, keywords: [params.name] };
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
    onOpenSubLevel: params.onOpenSubLevel
      ? () => params.onOpenSubLevel!(item)
      : undefined
  }));
}

function buildTabCommandPaletteItems<TTab extends string>(
  config: TabCommandPaletteConfig<TTab> & {
    tabs: Array<
      TabCommandPaletteConfig<TTab>['tabs'][number] & {
        icon?: CommandPaletteItem['icon'];
      }
    >;
  }
): CommandPaletteItem[] {
  return config.tabs.map((tabItem) => ({
    id: `${config.idPrefix}.${tabItem.tab}`,
    labelKey: tabItem.labelKey,
    icon: tabItem.icon ?? config.icon,
    onSelect: () => {
      config.onSelectTab(tabItem.tab);
    }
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

      return navItem ? [t(navItem.labelKey)] : null;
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

export function buildSettingsItems(
  onSelectTab: (tab: SettingsTab) => void,
  options: { canAccessBilling?: boolean } = {}
): CommandPaletteItem[] {
  const tabs: Array<{ tab: SettingsTab; labelKey: string }> = [
    { tab: 'profile', labelKey: 'settings.tabs.profile' },
    { tab: 'appearance', labelKey: 'settings.tabs.appearance' },
    { tab: 'notifications', labelKey: 'settings.tabs.notifications' },
    { tab: 'security', labelKey: 'settings.tabs.security' },
    ...(options.canAccessBilling !== false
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

    return {
      id: `${params.idPrefix}.${invoice.id}`,
      labelKey: [displayInvoiceNumber, patientName, amount, statusLabel]
        .filter(Boolean)
        .join(' · '),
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
  clinicalTabsAllowed?: boolean;
}): CommandPaletteItem[] {
  const tabs =
    params.clinicalTabsAllowed === false
      ? PATIENT_DETAIL_TABS.filter((row) => !CLINICAL_PATIENT_TABS.has(row.tab))
      : PATIENT_DETAIL_TABS;

  return buildTabCommandPaletteItems({
    idPrefix: `patientTabs.${params.patientId}`,
    tabs,
    icon: UserIcon,
    onSelectTab: params.onSelectTab
  });
}
