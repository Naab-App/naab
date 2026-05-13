import { useCallback, useMemo, useRef, useState } from 'react';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { queryClient } from '@/lib/convex/client';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import type {
  FamilyMember,
  FamilyResponse
} from '@/lib/convex/data/families/types';
import { warmRouteDataForPath } from '@/lib/routing/app-route-data-warmers';
import { handleAppError, handleConvexError } from '@/lib/errors';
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
import { useNavigate, useParams } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { CopyableText } from '@/components/common/copyable-text';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { cn } from '@/utils/common/cn';
import { formatCurrency, parseNumeric } from '@/utils/common/currency';
import { formatDate } from '@/utils/common/date-format';
import { formatIsraelPalestinePhoneForLocalListDisplay } from '@/utils/common/normalize-israel-palestine-phone';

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

export interface FamilyDetailMemberRow {
  id: string;
  customId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  avatar: string | null;
  totalInvoiced: number;
  totalPaid: number;
  totalUnpaid: number;
  visitCount: number;
  lastVisitAt: string | null;
  isHead: boolean;
  hasOutstandingBalance: boolean;
  hasRecentVisitThisWeek: boolean;
}

const FAMILY_DETAIL_MEMBER_SEARCH_FIELDS: (keyof FamilyDetailMemberRow)[] = [
  'name',
  'phone',
  'email'
];

interface WeekRange {
  start: Date;
  end: Date;
}

function formatInteger(value: number): string {
  return value.toLocaleString('en-US', {
    maximumFractionDigits: 0
  });
}

function formatNullableDate(language: string, value: string | null): string {
  return value ? formatDate(language, value) : '-';
}

function getCurrentWeekRange(): WeekRange {
  const end = new Date();
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());

  return { start, end };
}

function isDateInRange(value: string | null, range: WeekRange): boolean {
  if (!value) {
    return false;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return date >= range.start && date <= range.end;
}

function toMemberRow(
  member: FamilyMember,
  currentWeekRange: WeekRange
): FamilyDetailMemberRow {
  return {
    id: member.id,
    customId: member.customId,
    name: member.fullName,
    phone: member.phone,
    email: member.email,
    avatar: member.photoUrl,
    totalInvoiced: member.totalInvoiced,
    totalPaid: member.totalPaid,
    totalUnpaid: member.totalUnpaid,
    visitCount: member.visitCount,
    lastVisitAt: member.lastVisitAt,
    isHead: member.isHead,
    hasOutstandingBalance: member.totalUnpaid > 0,
    hasRecentVisitThisWeek: isDateInRange(member.lastVisitAt, currentWeekRange)
  };
}

export type FamilyDetailHook = ReturnType<typeof useFamilyDetail>;

export function useFamilyDetail(props: FamilyDetailPropsHook) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const routeParams = useParams({ from: '/_app/families_/$familyId' });
  const familyId = routeParams.familyId;
  const permissions = usePermissions();
  const warmedPatientDetailIdsRef = useRef<Set<string>>(new Set());
  const [isAssignMembersDialogOpen, setIsAssignMembersDialogOpen] =
    useState(false);

  const familyQuery = familiesHooks.useGetFamily(familyId, {
    enabled: !!familyId
  });
  const manageMembersMutation = familiesHooks.useManageFamilyMembers();
  const removeMemberMutation = familiesHooks.useRemoveFamilyMember();

  const family = familyQuery.data ?? props.familyData ?? null;
  const stats = family?.stats;
  const currentWeekRange = useMemo(() => getCurrentWeekRange(), []);
  const members = useMemo(
    () =>
      (family?.members ?? []).map((member) =>
        toMemberRow(member, currentWeekRange)
      ),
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
      field: 'id',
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

  const memberTabFilter = useCallback(
    (member: FamilyDetailMemberRow, filterValue: string) => {
      if (filterValue === 'outstanding') {
        return member.hasOutstandingBalance;
      }
      if (filterValue === 'recentVisits') {
        return member.hasRecentVisitThisWeek;
      }

      return true;
    },
    []
  );

  const openAssignMembersDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !canManageMembers) {
      toast.error(t('errors.permissionDenied'));

      return;
    }
    setIsAssignMembersDialogOpen(true);
  }, [canManageMembers, permissions.isPermissionsReady, t]);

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

  const warmPatientDetailRoute = useCallback((patientId: string) => {
    const warmedPatientDetailIds = warmedPatientDetailIdsRef.current;
    if (warmedPatientDetailIds.has(patientId)) {
      return;
    }

    warmedPatientDetailIds.add(patientId);

    void (async () => {
      try {
        await Promise.all([
          warmRouteDataForPath(queryClient, `/patients/${patientId}`, {}),
          import('@/pages/_app/patient-detail')
        ]);
      } catch {
        warmedPatientDetailIds.delete(patientId);
      }
    })();
  }, []);

  const handleMemberClick = useCallback(
    (member: FamilyDetailMemberRow) => {
      if (!canReadPatients) {
        return;
      }
      warmPatientDetailRoute(member.id);
      navigate({
        to: '/patients/$patientId',
        params: { patientId: member.id }
      });
    },
    [canReadPatients, navigate, warmPatientDetailRoute]
  );

  const handleMemberHover = useCallback(
    (member: FamilyDetailMemberRow) => {
      if (!canReadPatients) {
        return;
      }
      warmPatientDetailRoute(member.id);
    },
    [canReadPatients, warmPatientDetailRoute]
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
        handleConvexError(error, {
          onUnknown: (unknown) => handleAppError(unknown)
        });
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
        handleConvexError(error, {
          onUnknown: (unknown) => handleAppError(unknown)
        });
      }
    },
    [canManageMembers, family, isMemberMutationPending, removeMemberMutation, t]
  );

  const columns: ColumnDef<FamilyDetailMemberRow>[] = useMemo(() => {
    const baseColumns: ColumnDef<FamilyDetailMemberRow>[] = [
      {
        accessorKey: 'name',
        header: t('families.detail.columns.member'),
        cell: (info) => {
          const member = info.row.original;

          return (
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar
                name={member.name}
                imageUrl={member.avatar}
                size="md"
                variant={member.isHead ? 'default' : 'soft'}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <TruncateText className="font-medium text-text-primary">
                    {member.name}
                  </TruncateText>
                  {member.isHead && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-200/70 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-400">
                      <CrownIcon className="size-3" weight="fill" />
                      {t('families.dialog.head')}
                    </span>
                  )}
                </div>
                {member.customId ? (
                  <span className="text-xs text-text-tertiary">
                    {member.customId}
                  </span>
                ) : null}
              </div>
            </div>
          );
        }
      },
      {
        accessorKey: 'phone',
        header: t('families.detail.columns.phone'),
        cell: (info) => {
          const phone = info.getValue<string | null>();
          if (!phone?.trim()) {
            return <span className="text-text-primary">-</span>;
          }
          const displayPhone =
            formatIsraelPalestinePhoneForLocalListDisplay(phone);

          return (
            <CopyableText
              value={displayPhone}
              textClassName="text-text-primary"
            />
          );
        }
      },
      {
        accessorKey: 'totalInvoiced',
        header: t('families.detail.columns.totalInvoiced'),
        meta: { align: 'center' },
        cell: (info) => (
          <span dir="ltr" className="font-medium text-text-primary">
            {formatCurrency(parseNumeric(info.getValue<number>()))}
          </span>
        )
      },
      {
        accessorKey: 'totalPaid',
        header: t('families.detail.columns.totalPaid'),
        meta: { align: 'center' },
        cell: (info) => (
          <span dir="ltr" className="font-medium text-success">
            {formatCurrency(parseNumeric(info.getValue<number>()))}
          </span>
        )
      },
      {
        accessorKey: 'totalUnpaid',
        header: t('families.detail.columns.outstanding'),
        meta: { align: 'center' },
        cell: (info) => {
          const value = parseNumeric(info.getValue<number>());

          return (
            <span
              dir="ltr"
              className={cn(
                'font-medium',
                value > 0 ? 'text-error' : 'text-text-primary'
              )}
            >
              {formatCurrency(value)}
            </span>
          );
        }
      },
      {
        accessorKey: 'visitCount',
        header: t('families.detail.columns.visits'),
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-text-primary">
            {formatInteger(info.getValue<number>())}
          </span>
        )
      },
      {
        accessorKey: 'lastVisitAt',
        header: t('families.detail.columns.lastVisit'),
        cell: (info) => (
          <span className="text-text-secondary">
            {formatNullableDate(i18n.language, info.getValue<string | null>())}
          </span>
        )
      }
    ];

    if (!canManageMembers) {
      return baseColumns;
    }

    return [
      ...baseColumns,
      {
        id: 'actions',
        header: '',
        meta: { actionsWidth: 48, align: 'end' }
      }
    ];
  }, [canManageMembers, i18n.language, t]);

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

  return useMemo(
    () => ({
      familyId,
      family,
      members,
      columns,
      rowActions,
      statCards,
      tabs,
      memberTabFilter,
      assignMembersAction,
      tableLabels,
      isAssignMembersDialogOpen,
      closeAssignMembersDialog,
      isMembersLoading: familyQuery.isPending && members.length === 0,
      isMembersFetching: familyQuery.isFetching,
      searchFields: FAMILY_DETAIL_MEMBER_SEARCH_FIELDS,
      handleMemberClick,
      handleMemberHover,
      isMemberRowClickable: () => canReadPatients
    }),
    [
      assignMembersAction,
      canReadPatients,
      closeAssignMembersDialog,
      columns,
      family,
      familyId,
      familyQuery.isFetching,
      familyQuery.isPending,
      handleMemberClick,
      handleMemberHover,
      isAssignMembersDialogOpen,
      members,
      memberTabFilter,
      rowActions,
      statCards,
      tabs,
      tableLabels
    ]
  );
}
