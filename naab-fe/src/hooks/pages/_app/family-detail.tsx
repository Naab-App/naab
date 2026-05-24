import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import type { FamilyResponse } from '@/lib/convex/data/families/types';
import { handleError } from '@/lib/errors';
import type { FamilyDetailMemberTabFilter } from '@/schemas/routes/_app/family-detail';
import {
  CalendarCheckIcon,
  ClockCounterClockwiseIcon,
  CrownIcon,
  PlusIcon,
  ReceiptIcon,
  TrashIcon,
  UserCircleIcon,
  UsersFourIcon,
  WalletIcon
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { buildFamilyDetailColumns } from '@/hooks/pages/_app/families/family-detail-columns';
import {
  FAMILY_DETAIL_MEMBER_SEARCH_FIELDS,
  type FamilyDetailMemberRow,
  getFamilyDetailCurrentWeekRange,
  mapFamilyMembersToRows
} from '@/hooks/pages/_app/families/family-detail-member-row';
import { prefetchFamilyAssignMembersDialogQueries } from '@/hooks/pages/_app/families/family-assign-members-dialog-prefetch';
import { formatCurrency } from '@/utils/common/currency';

interface FamilyDetailPropsHook {
  familyData?: FamilyResponse | null;
}

interface FamilyDetailStatCard {
  title: string;
  value: string;
  icon: Icon;
  variant?: 'default' | 'success' | 'error';
  sensitive?: boolean;
}

const DEFAULT_FAMILY_DETAIL_MEMBER_TAB: FamilyDetailMemberTabFilter = 'all';

function formatInteger(value: number): string {
  return value.toLocaleString('en-US', {
    maximumFractionDigits: 0
  });
}

export type FamilyDetailHook = ReturnType<typeof useFamilyDetail>;

export function useFamilyDetail(props: FamilyDetailPropsHook = {}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const routeParams = useParams({ from: '/_app/families_/$familyId' });
  const tab = useSearch({
    from: '/_app/families_/$familyId',
    select: (search) => search.tab
  });
  const familyId = routeParams.familyId;
  const permissions = usePermissions();
  const [isAssignMembersDialogOpen, setIsAssignMembersDialogOpen] =
    useState(false);

  const familyQuery = familiesHooks.useGetFamily(familyId, {
    enabled: !!familyId
  });
  const manageMembersMutation = familiesHooks.useManageFamilyMembers();
  const removeMemberMutation = familiesHooks.useRemoveFamilyMember();

  const family = familyQuery.data ?? props.familyData ?? null;
  const stats = family?.stats;
  const currentWeekRange = useMemo(() => getFamilyDetailCurrentWeekRange(), []);
  const members = useMemo(
    () => mapFamilyMembersToRows(family?.members ?? [], currentWeekRange),
    [currentWeekRange, family?.members]
  );
  const isMemberMutationPending =
    manageMembersMutation.isPending || removeMemberMutation.isPending;

  const canManageMembers =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.FAMILIES_MANAGE_MEMBERS);
  const canReadPatients =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENTS_READ);

  useEffect(() => {
    if (!familyId.length || !canManageMembers) {
      return;
    }

    prefetchFamilyAssignMembersDialogQueries(queryClient, familyId);
  }, [canManageMembers, familyId, queryClient]);

  const statCards = useMemo<FamilyDetailStatCard[]>(
    () => [
      {
        title: t('families.detail.stats.members'),
        value: formatInteger(stats?.memberCount ?? 0),
        icon: UsersFourIcon
      },
      {
        title: t('families.detail.stats.totalInvoiced'),
        value: formatCurrency(stats?.totalInvoiced ?? 0),
        icon: ReceiptIcon,
        sensitive: true
      },
      {
        title: t('families.detail.stats.totalPaid'),
        value: formatCurrency(stats?.totalPaid ?? 0),
        icon: WalletIcon,
        variant: 'success',
        sensitive: true
      },
      {
        title: t('families.detail.stats.outstanding'),
        value: formatCurrency(stats?.totalUnpaid ?? 0),
        icon: ClockCounterClockwiseIcon,
        sensitive: true
      },
      {
        title: t('families.detail.stats.upcomingVisits'),
        value: formatInteger(stats?.upcomingVisitCount ?? 0),
        icon: CalendarCheckIcon
      }
    ],
    [stats, t]
  );

  const tabs = useMemo<DataTableTabsConfig<FamilyDetailMemberRow>>(
    () => ({
      field: 'tabFilters',
      tabs: [
        {
          label: t('families.detail.tabs.outstanding'),
          value: 'outstanding'
        },
        {
          label: t('families.detail.tabs.recentVisits'),
          value: 'recentVisits'
        }
      ]
    }),
    [t]
  );

  const memberTabFilter = tab ?? DEFAULT_FAMILY_DETAIL_MEMBER_TAB;
  const handleMemberTabFilterChange = useCallback(
    (value: FamilyDetailMemberTabFilter) => {
      if (value === memberTabFilter) {
        return;
      }

      navigate({
        to: '/families/$familyId',
        params: { familyId },
        search: (previous) => ({
          ...previous,
          tab: value === DEFAULT_FAMILY_DETAIL_MEMBER_TAB ? undefined : value
        })
      });
    },
    [familyId, memberTabFilter, navigate]
  );

  const openAssignMembersDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !canManageMembers) {
      toast.error(t('errors.permissionDenied'));

      return;
    }

    prefetchFamilyAssignMembersDialogQueries(queryClient, familyId);
    setIsAssignMembersDialogOpen(true);
  }, [
    canManageMembers,
    familyId,
    permissions.isPermissionsReady,
    queryClient,
    t
  ]);

  const closeAssignMembersDialog = useCallback(() => {
    setIsAssignMembersDialogOpen(false);
  }, []);

  const assignMembersAction = useMemo<DataTableAction>(
    () => ({
      label: t('families.detail.action.assignMembers'),
      icon: PlusIcon,
      permission: { permission: PERMISSIONS.FAMILIES_MANAGE_MEMBERS },
      onClick: openAssignMembersDialog
    }),
    [openAssignMembersDialog, t]
  );

  const handleMemberClick = useCallback(
    (member: FamilyDetailMemberRow) => {
      if (!canReadPatients) {
        return;
      }
      navigate({
        to: '/patients/$patientId',
        params: { patientId: member.id }
      });
    },
    [canReadPatients, navigate]
  );

  const handleSetAsHead = useCallback(
    async (member: FamilyDetailMemberRow) => {
      if (!family || !canManageMembers || isMemberMutationPending) {
        return;
      }
      try {
        await manageMembersMutation.mutateAsync({
          familyId: family.id,
          body: {
            memberPatientIds: members.map((item) => item.id),
            headPatientId: member.id
          }
        });
        toast.success(t('families.toast.memberUpdated'));
      } catch (error) {
        handleError(error);
      }
    },
    [
      canManageMembers,
      family,
      isMemberMutationPending,
      manageMembersMutation,
      members,
      t
    ]
  );

  const handleRemoveMember = useCallback(
    async (member: FamilyDetailMemberRow) => {
      if (!family || !canManageMembers || isMemberMutationPending) {
        return;
      }
      try {
        await removeMemberMutation.mutateAsync({
          familyId: family.id,
          body: { patientId: member.id }
        });
        toast.success(t('families.detail.toast.memberRemoved'));
      } catch (error) {
        handleError(error);
      }
    },
    [canManageMembers, family, isMemberMutationPending, removeMemberMutation, t]
  );

  const columns = useMemo(
    () =>
      buildFamilyDetailColumns(t, i18n.language, canManageMembers),
    [canManageMembers, i18n.language, t]
  );

  const rowActions:
    | DataTableRowActionsConfig<FamilyDetailMemberRow>
    | undefined = useMemo(() => {
    if (!canManageMembers) {
      return undefined;
    }

    return {
      mode: 'menu',
      enableRowContextMenu: true,
      menuWidthClassName: 'w-48',
      actionsColumnWidth: 48,
      getActions: (member) => [
        {
          key: 'set-head',
          label: t('families.action.setAsHead'),
          icon: CrownIcon,
          permission: { permission: PERMISSIONS.FAMILIES_MANAGE_MEMBERS },
          disabled: member.isHead || isMemberMutationPending,
          onClick: handleSetAsHead
        },
        {
          key: 'remove',
          label: t('families.dialog.removeMember'),
          icon: TrashIcon,
          permission: { permission: PERMISSIONS.FAMILIES_MANAGE_MEMBERS },
          destructive: true,
          disabled: isMemberMutationPending,
          onClick: handleRemoveMember
        }
      ]
    };
  }, [
    canManageMembers,
    handleRemoveMember,
    handleSetAsHead,
    isMemberMutationPending,
    t
  ]);

  const tableLabels = useMemo(
    () => ({
      entriesKey: 'families.detail.labels.entries',
      documentsKey: 'families.detail.labels.documents',
      entriesIcon: UserCircleIcon,
      allTabLabel: t('families.detail.tabs.all'),
      emptyTitle: t('families.detail.labels.emptyMembers'),
      emptyDescription: t('families.detail.labels.emptyMembersDescription'),
      emptyIcon: UserCircleIcon,
      searchPlaceholder: t('families.detail.labels.searchMembers')
    }),
    [t]
  );

  return {
    familyId,
    family,
    members,
    columns,
    rowActions,
    statCards,
    tabs,
    memberTabFilter,
    handleMemberTabFilterChange,
    assignMembersAction,
    tableLabels,
    isAssignMembersDialogOpen,
    closeAssignMembersDialog,
    isMembersLoading: familyQuery.isPending && members.length === 0,
    isMembersFetching: familyQuery.isFetching,
    searchFields: FAMILY_DETAIL_MEMBER_SEARCH_FIELDS,
    handleMemberClick,
    handleMemberHover: undefined,
    isMemberRowClickable: () => canReadPatients
  };
}
