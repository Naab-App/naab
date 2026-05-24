import { useCallback, useMemo } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type { DeepSearchConfig } from '@/@types/core/command-palette';
import type { CommandPaletteUnifiedEntitySearchResponse } from '@/lib/convex/data/command-palette/types';
import type { InvoiceListItem } from '@/lib/convex/data/invoices';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { ENTITY_LIST_NAV_ITEMS } from '@/constants/core/command-palette';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type { EntityActionType } from '@/hooks/core/entity-actions';
import {
  type EntitySearchBucket,
  GLOBAL_ENTITY_SEARCH_BUCKETS,
  GLOBAL_SEARCH_LIMIT
} from '@/hooks/core/command-palette/constants';
import { buildEntitySearchItems } from '@/hooks/core/command-palette/helpers';
import type { EntityActionsByType } from '@/hooks/core/command-palette/types';
import { openPaymentDialogForSalesInvoice } from '@/hooks/pages/_app/sales/payment-dialog';
import {
  type CommandPalettePatientSummary,
  type CommandPaletteStaffMemberSummary,
  buildInvoiceItems,
  buildPatientItems,
  buildPatientTabsItems,
  buildSettingsItems,
  buildStaffItems,
  getCommandPaletteBreadcrumb
} from '@/utils/core/command-palette/item-builders';

interface UseCommandPaletteItemsOptions {
  currentLevel: CommandPaletteLevelState;
  unifiedData: CommandPaletteUnifiedEntitySearchResponse | undefined;
  salesInvoices: InvoiceListItem[];
  canShowGlobalSearch: boolean;
  entityListBucket: EntitySearchBucket | undefined;
  entityActionsByType: EntityActionsByType;
  close: () => void;
  navigateToPatient: (patientId: string) => void;
  openPatientTabsLevel: (params: {
    patientId: string;
    patientName: string;
  }) => void;
  navigateToStaffMember: (memberId: string) => void;
}

export function useCommandPaletteItems(options: UseCommandPaletteItemsOptions) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();

  const breadcrumb = useMemo(
    () => getCommandPaletteBreadcrumb(options.currentLevel, t),
    [options.currentLevel, t]
  );

  const patientsData: CommandPalettePatientSummary[] =
    options.currentLevel.type === 'patients'
      ? (options.unifiedData?.patients ?? [])
      : [];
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
        onSelect: (patient) => options.navigateToPatient(patient.id),
        onOpenSubLevel: (patient) =>
          options.openPatientTabsLevel({
            patientId: patient.id,
            patientName: patient.fullName
          })
      }),
    [options.navigateToPatient, options.openPatientTabsLevel]
  );

  const patientsGroupItems = useMemo<CommandPaletteItem[]>(
    () =>
      patientsData.length
        ? buildPatientsCommandItems(patientsData, 'patient')
        : [],
    [buildPatientsCommandItems, patientsData]
  );

  const globalPatientsItems = useMemo<CommandPaletteItem[]>(() => {
    if (options.currentLevel.type !== 'root' || !options.canShowGlobalSearch) {
      return [];
    }

    const globalPatientRows = options.unifiedData?.patients ?? [];

    return globalPatientRows.length
      ? buildPatientsCommandItems(
          globalPatientRows,
          'globalSearch.patient',
          GLOBAL_SEARCH_LIMIT
        )
      : [];
  }, [
    buildPatientsCommandItems,
    options.canShowGlobalSearch,
    options.currentLevel.type,
    options.unifiedData?.patients
  ]);

  const staffMembers: CommandPaletteStaffMemberSummary[] =
    options.currentLevel.type === 'staff'
      ? (options.unifiedData?.staff ?? [])
      : [];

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
        onSelect: (member) => options.navigateToStaffMember(member.id)
      }),
    [options.navigateToStaffMember]
  );

  const staffGroupItems = useMemo<CommandPaletteItem[]>(
    () =>
      options.currentLevel.type === 'staff' && staffMembers.length
        ? buildStaffCommandItems(staffMembers, 'staff')
        : [],
    [buildStaffCommandItems, options.currentLevel.type, staffMembers]
  );

  const globalStaffItems = useMemo<CommandPaletteItem[]>(() => {
    if (options.currentLevel.type !== 'root' || !options.canShowGlobalSearch) {
      return [];
    }

    const globalStaffRows = options.unifiedData?.staff ?? [];

    return globalStaffRows.length
      ? buildStaffCommandItems(
          globalStaffRows,
          'globalSearch.staff',
          GLOBAL_SEARCH_LIMIT
        )
      : [];
  }, [
    buildStaffCommandItems,
    options.canShowGlobalSearch,
    options.currentLevel.type,
    options.unifiedData?.staff
  ]);

  const entityListItems = useMemo<CommandPaletteItem[]>(() => {
    if (
      options.currentLevel.type !== 'entityList' ||
      !options.entityListBucket
    ) {
      return [];
    }

    const navItem = ENTITY_LIST_NAV_ITEMS.find(
      (entry) => entry.entityType === options.currentLevel.entityType
    );
    if (!navItem) {
      return [];
    }

    return buildEntitySearchItems({
      entityType: options.currentLevel.entityType,
      items: options.unifiedData?.[options.entityListBucket] ?? [],
      idPrefix: options.currentLevel.entityType,
      navItem,
      entityActionsByType: options.entityActionsByType,
      language: i18n.language,
      t
    });
  }, [
    options.currentLevel,
    options.entityActionsByType,
    options.entityListBucket,
    i18n.language,
    options.unifiedData,
    t
  ]);

  const globalEntityGroups = useMemo(() => {
    if (
      options.currentLevel.type !== 'root' ||
      !options.canShowGlobalSearch ||
      !options.unifiedData
    ) {
      return [];
    }

    return GLOBAL_ENTITY_SEARCH_BUCKETS.flatMap(({ entityType, bucket }) => {
      const navItem = ENTITY_LIST_NAV_ITEMS.find(
        (entry) => entry.entityType === entityType
      );
      const items = options.unifiedData![bucket] as { id: string; name: string }[];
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
            entityActionsByType: options.entityActionsByType,
            language: i18n.language,
            t
          })
        }
      ];
    });
  }, [
    options.canShowGlobalSearch,
    options.currentLevel.type,
    options.entityActionsByType,
    i18n.language,
    options.unifiedData,
    t
  ]);

  const allSettingsItems = useMemo<CommandPaletteItem[]>(
    () =>
      buildSettingsItems(
        (tab) => {
          options.close();
          router.navigate({
            to: '/settings',
            search: { tab }
          });
        },
        { canAccessBilling: canAccessBillingSettings }
      ),
    [canAccessBillingSettings, options.close, router]
  );

  const settingsGroupItems = useMemo<CommandPaletteItem[]>(
    () =>
      options.currentLevel.type === 'settings' ? allSettingsItems : [],
    [options.currentLevel.type, allSettingsItems]
  );

  const salesGroupItems = useMemo<CommandPaletteItem[]>(
    () =>
      options.currentLevel.type === 'sales'
        ? buildInvoiceItems({
            invoices: options.salesInvoices,
            idPrefix: 'invoice',
            getStatusLabel: (status) => t(`sales.table.status.${status}`),
            onSelect: (invoice) => {
              openPaymentDialogForSalesInvoice(invoice);
            }
          })
        : [],
    [options.currentLevel.type, options.salesInvoices, t]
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
    if (options.currentLevel.type !== 'patientTabs') {
      return [];
    }

    const patientId = options.currentLevel.patientId;

    return buildPatientTabsItems({
      patientId,
      clinicalTabsAllowed: permissions.isPermissionsReady
        ? visitsTreatmentPlansPermissions.canView
        : undefined,
      onSelectTab: (tab) => {
        options.close();
        router.navigate({
          to: '/patients/$patientId',
          params: { patientId },
          search: { tab }
        });
      }
    });
  }, [
    visitsTreatmentPlansPermissions.canView,
    options.currentLevel,
    options.close,
    permissions.isPermissionsReady,
    router
  ]);

  return {
    breadcrumb,
    patientsGroupItems,
    globalPatientsItems,
    staffGroupItems,
    globalStaffItems,
    entityListItems,
    globalEntityGroups,
    settingsGroupItems,
    salesGroupItems,
    deepSearchConfigs,
    patientTabsGroupItems
  };
}
