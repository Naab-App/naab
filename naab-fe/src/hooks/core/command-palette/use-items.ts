import { useCallback, useMemo } from 'react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import type { CommandPaletteLevelState } from '@/@types/core/command-palette';
import type { DeepSearchConfig } from '@/@types/core/command-palette';
import type { CommandPaletteUnifiedEntitySearchResponse } from '@/lib/convex/data/command-palette/types';
import type { InvoiceListItem, InvoiceListResponse } from '@/lib/convex/data/invoices/types';
import type { CommandPaletteItem } from '@/constants/core/command-palette';
import { ENTITY_LIST_NAV_ITEMS } from '@/constants/core/command-palette';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import type { EntityActionType } from '@/hooks/core/entity-actions';
import { useEntityActions } from '@/hooks/core/entity-actions';
import { openPaymentDialogForSalesInvoice } from '@/hooks/pages/_app/sales/payment-dialog';
import {
  GLOBAL_ENTITY_SEARCH_BUCKETS,
  GLOBAL_SEARCH_LIMIT
} from '@/hooks/core/command-palette/constants';
import { buildEntitySearchItems } from '@/hooks/core/command-palette/helpers';
import {
  type CommandPalettePatientSummary,
  type CommandPaletteStaffMemberSummary,
  buildInvoiceItems,
  buildPatientItems,
  buildPatientTabsItems,
  buildSettingsItems,
  buildStaffItems
} from '@/utils/core/command-palette/item-builders';

interface UseCommandPaletteItemsOptions {
  currentLevel: CommandPaletteLevelState;
  unifiedData: CommandPaletteUnifiedEntitySearchResponse | undefined;
  salesInvoicesData: InvoiceListResponse | undefined;
  entityListBucket?: keyof CommandPaletteUnifiedEntitySearchResponse;
  canShowGlobalSearch: boolean;
  close: () => void;
  openPatientTabsLevel: (params: {
    patientId: string;
    patientName: string;
  }) => void;
  navigateToPatient: (patientId: string) => void;
  navigateToStaffMember: (memberId: string) => void;
  entityActionsByType: Record<
    EntityActionType,
    ReturnType<typeof useEntityActions>
  >;
}

export function useCommandPaletteItems(options: UseCommandPaletteItemsOptions) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const permissions = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();

  const {
    currentLevel,
    unifiedData,
    salesInvoicesData,
    entityListBucket,
    canShowGlobalSearch,
    close,
    openPatientTabsLevel,
    navigateToPatient,
    navigateToStaffMember,
    entityActionsByType
  } = options;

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

  const patientsData: CommandPalettePatientSummary[] =
    currentLevel.type === 'patients' ? (unifiedData?.patients ?? []) : [];

  const patientsGroupItems = useMemo<CommandPaletteItem[]>(
    () =>
      patientsData.length
        ? buildPatientsCommandItems(patientsData, 'patient')
        : [],
    [buildPatientsCommandItems, patientsData]
  );

  const globalPatientsItems = useMemo<CommandPaletteItem[]>(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) return [];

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
    if (currentLevel.type !== 'root' || !canShowGlobalSearch) return [];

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
    if (currentLevel.type !== 'entityList' || !entityListBucket) return [];

    const navItem = ENTITY_LIST_NAV_ITEMS.find(
      (entry) => entry.entityType === currentLevel.entityType
    );
    if (!navItem) return [];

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

  const globalEntityGroups = useMemo(() => {
    if (currentLevel.type !== 'root' || !canShowGlobalSearch || !unifiedData) {
      return [];
    }

    return GLOBAL_ENTITY_SEARCH_BUCKETS.flatMap(({ entityType, bucket }) => {
      const navItem = ENTITY_LIST_NAV_ITEMS.find(
        (entry) => entry.entityType === entityType
      );
      const items = unifiedData[bucket] as { id: string; name: string }[];
      if (!navItem || items.length === 0) return [];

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
          router.navigate({ to: '/settings', search: { tab } });
        },
        { canAccessBilling: canAccessBillingSettings }
      ),
    [canAccessBillingSettings, close, router]
  );

  const settingsGroupItems = useMemo<CommandPaletteItem[]>(
    () => (currentLevel.type === 'settings' ? allSettingsItems : []),
    [allSettingsItems, currentLevel.type]
  );

  const salesInvoices: InvoiceListItem[] =
    currentLevel.type === 'sales' ? (salesInvoicesData?.data ?? []) : [];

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
    if (currentLevel.type !== 'patientTabs') return [];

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
    close,
    currentLevel,
    permissions.isPermissionsReady,
    router,
    visitsTreatmentPlansPermissions.canView
  ]);

  return {
    patientsGroupItems,
    globalPatientsItems,
    staffGroupItems,
    globalStaffItems,
    entityListItems,
    globalEntityGroups,
    settingsGroupItems,
    salesGroupItems,
    patientTabsGroupItems,
    deepSearchConfigs
  };
}
