import { useCallback, useMemo } from 'react';
import type {
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import type { DentistListItem } from '@/lib/convex/data/dentists/types';
import { handleError } from '@/lib/errors';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import type { StaffSearch } from '@/schemas/routes/_app/staff';
import {
  IdentificationBadgeIcon,
  PencilSimpleIcon,
  TrashIcon,
  UserPlusIcon
} from '@phosphor-icons/react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import {
  type EditDentistData,
  useEditDentistDialog
} from '@/hooks/pages/_app/dentists/edit-dentist-dialog';
import {
  type DeleteStaffData,
  useDeleteStaffDialog
} from '@/hooks/pages/_app/staff/delete-staff-dialog';
import { useEditStaffDialog } from '@/hooks/pages/_app/staff/edit-staff-dialog';
import { useInviteMemberDialog } from '@/hooks/pages/_app/staff/invite-member-dialog';

export type StaffTabFilter = Exclude<StaffSearch['tab'], undefined>;

const DEFAULT_TAB_FILTER: StaffTabFilter = 'all';

type StaffStatus = 'active' | 'pending';

export interface StaffMember {
  id: string;
  memberId: string;
  odataUserId: string;
  name: string | null;
  email: string | null;
  image?: string | null;
  role: StaffRole;
  status: StaffStatus;
  createdAt: Date;
  dentistId?: string;
  commissionRate?: number | null;
  color?: string | null;
}

type StaffDeleteStatus = 'active' | 'pending';

interface UseMembersData {
  id: string;
  userId: string;
  role: string;
  createdAt: Date;
  user?: {
    id: string;
    name: string | null;
    email: string | null;
    image?: string | null;
  };
}

interface UseInvitationsData {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: Date;
  organizationId: string;
  inviterId: string;
}

interface StaffPropsHook {
  membersData: UseMembersData[] | unknown;
  invitationsData: UseInvitationsData[] | unknown;
  dentistsData?: { data: DentistListItem[] } | null;
  isLoading?: boolean;
  isFetching?: boolean;
  tableSorting?: SortingState;
  tabFilter: StaffTabFilter;
  onTabFilterChange: (value: string) => void;
  onActiveStaffClick?: (staff: StaffMember) => void;
  onActiveStaffHover?: (staff: StaffMember) => void;
}

function matchesStaffTabFilter(
  staff: StaffMember,
  tabFilter: StaffTabFilter
): boolean {
  return (
    tabFilter === DEFAULT_TAB_FILTER ||
    (tabFilter === 'dentist'
      ? staff.role === 'dentist' || !!staff.dentistId
      : staff.role === tabFilter)
  );
}

function isStaffDentist(staff: StaffMember): boolean {
  return staff.role === 'dentist' || !!staff.dentistId;
}

function canOpenOwnerDentistDialog(staff: StaffMember): boolean {
  return (
    staff.status === 'active' && staff.role === 'owner' && !!staff.dentistId
  );
}

export type StaffHook = ReturnType<typeof useStaff>;

export function useStaffColumns() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as 'ar' | 'en';
  const dateLocale = locale === 'ar' ? ar : enUS;

  return useMemo<ColumnDef<StaffMember>[]>(() => {
    const roleMeta: Record<
      StaffRole,
      {
        label: string;
        variant: 'default' | 'success' | 'warning' | 'secondary';
      }
    > = {
      owner: { label: t('staff.roles.owner'), variant: 'default' },
      admin: { label: t('staff.roles.admin'), variant: 'secondary' },
      dentist: { label: t('staff.roles.dentist'), variant: 'success' },
      receptionist: {
        label: t('staff.roles.receptionist'),
        variant: 'warning'
      },
      member: { label: t('staff.roles.member'), variant: 'secondary' }
    };

    const statusMeta: Record<
      StaffStatus,
      {
        label: string;
        variant: 'default' | 'success' | 'warning' | 'secondary';
      }
    > = {
      active: { label: t('staff.status.active'), variant: 'success' },
      pending: { label: t('staff.status.pending'), variant: 'warning' }
    };

    const baseColumns: ColumnDef<StaffMember>[] = [
      {
        accessorKey: 'name',
        header: t('staff.columns.name'),
        meta: {
          align: 'start',
          filterType: 'string',
          filterLabel: t('staff.columns.name')
        },
        cell: (info) => {
          const staff = info.row.original;

          const nameLabel =
            staff.status === 'pending'
              ? t('staff.defaults.pendingName')
              : staff.name?.trim()
                ? staff.name
                : t('staff.defaults.name');
          const emailDisplay = staff.email?.trim() ? staff.email : '-';

          return (
            <div className="flex items-center gap-3">
              <UserAvatar
                name={nameLabel}
                imageUrl={staff.image}
                color={staff.color}
                size="md"
              />
              <div className="flex flex-col min-w-0">
                <TruncateText className="font-medium text-text-primary w-fit">
                  {nameLabel}
                </TruncateText>
                <TruncateText className="text-sm text-text-secondary">
                  {emailDisplay}
                </TruncateText>
              </div>
            </div>
          );
        }
      },
      {
        accessorKey: 'role',
        header: t('staff.columns.role'),
        meta: {
          align: 'start',
          filterType: 'enum',
          filterLabel: t('staff.columns.role'),
          filterOptions: (
            ['owner', 'admin', 'dentist', 'receptionist'] as const
          ).map((value) => ({
            label: t(`staff.roles.${value}`),
            value
          }))
        },
        cell: (info) => {
          const staff = info.row.original;
          const meta = roleMeta[staff.role] ?? roleMeta.member;

          return (
            <div className="flex flex-wrap items-center justify-start gap-1.5">
              <Badge variant={meta.variant} className="capitalize">
                {meta.label}
              </Badge>
            </div>
          );
        }
      },
      {
        id: 'isDentist',
        header: t('staff.columns.dentist'),
        meta: { align: 'center', filterable: false },
        cell: (info) => {
          const isDentist = isStaffDentist(info.row.original);

          return (
            <Badge
              variant={isDentist ? 'success' : 'secondary'}
              className="min-w-10"
            >
              {t(
                isDentist ? 'staff.dentistStatus.yes' : 'staff.dentistStatus.no'
              )}
            </Badge>
          );
        }
      },
      {
        accessorKey: 'status',
        header: t('staff.columns.status'),
        meta: { align: 'center', filterable: false },
        cell: (info) => {
          const staff = info.row.original;
          const meta = statusMeta[staff.status];

          return (
            <Badge variant={meta.variant} className="capitalize">
              {meta.label}
            </Badge>
          );
        }
      },
      {
        accessorKey: 'commissionRate',
        header: t('staff.columns.commission'),
        meta: {
          align: 'center',
          filterType: 'number',
          filterLabel: t('staff.columns.commission')
        },
        cell: (info: { row: { original: StaffMember } }) => {
          const staff = info.row.original;
          const commissionRate = isStaffDentist(staff)
            ? `${staff.commissionRate ?? 0}%`
            : '-';

          return (
            <span className="text-text-secondary text-sm">
              {commissionRate}
            </span>
          );
        }
      } as ColumnDef<StaffMember>,
      {
        accessorKey: 'createdAt',
        header: t('staff.columns.joinedAt'),
        meta: {
          align: 'center',
          filterType: 'date',
          filterLabel: t('staff.columns.joinedAt')
        },
        cell: (info) => {
          const staff = info.row.original;

          return (
            <span className="text-text-secondary text-sm">
              {staff.status === 'pending'
                ? '-'
                : formatDistanceToNow(staff.createdAt, {
                    addSuffix: true,
                    locale: dateLocale
                  })}
            </span>
          );
        }
      }
    ];

    return [
      ...baseColumns,
      {
        id: 'actions',
        header: '',
        meta: { align: 'end' }
      } as ColumnDef<StaffMember>
    ];
  }, [dateLocale, t]);
}

export function useStaff(props: StaffPropsHook) {
  const { t } = useTranslation();
  const { tabFilter, onTabFilterChange } = props;
  const permissions = usePermissions();
  const canEditStaffPermissions =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.ROLES_UPDATE);

  const editStaffDialog = useEditStaffDialog({
    dentistsData: props.dentistsData ?? null
  });
  const editDentistDialog = useEditDentistDialog();
  const deleteStaffDialog = useDeleteStaffDialog();
  const inviteMemberDialog = useInviteMemberDialog();
  const promoteMember = dentistsHooks.usePromoteMember();
  const promoteMemberFn = promoteMember.mutateAsync;
  const isPromotingMember = promoteMember.isPending;

  const membersArray = Array.isArray(props.membersData)
    ? props.membersData
    : [];

  const invitationsArray = Array.isArray(props.invitationsData)
    ? props.invitationsData
    : [];

  const dentistByUserId = useMemo(() => {
    const dentistsArray = Array.isArray(props.dentistsData?.data)
      ? props.dentistsData.data
      : [];
    const map = new Map<
      string,
      { id: string; commissionRate: number | null; color?: string | null }
    >();
    for (const d of dentistsArray) {
      map.set(d.userId, {
        id: d.id,
        commissionRate: d.commissionRate,
        color: d.color
      });
    }

    return map;
  }, [props.dentistsData]);

  const allStaff: StaffMember[] = useMemo(() => {
    const members: StaffMember[] = membersArray.map(
      (member: UseMembersData) => {
        const dentistMeta = dentistByUserId.get(member.userId);

        return {
          id: member.id,
          memberId: member.id,
          odataUserId: member.userId,
          name: member.user?.name ?? null,
          email: member.user?.email ?? null,
          image: member.user?.image ?? null,
          role: member.role as StaffRole,
          status: 'active' as StaffStatus,
          createdAt: new Date(member.createdAt),
          ...(dentistMeta
            ? {
                dentistId: dentistMeta.id,
                commissionRate: dentistMeta.commissionRate,
                color: dentistMeta.color
              }
            : {})
        };
      }
    );

    const memberEmailSet = new Set(
      members
        .map((m) => m.email?.trim().toLowerCase())
        .filter((e): e is string => !!e)
    );

    const invitations: StaffMember[] = invitationsArray
      .filter(
        (invitation: UseInvitationsData) =>
          invitation.status === 'pending' &&
          !memberEmailSet.has(invitation.email.toLowerCase())
      )
      .map((invitation: UseInvitationsData) => ({
        id: invitation.id,
        memberId: invitation.id,
        odataUserId: '',
        name: null,
        email: invitation.email,
        image: null,
        role: invitation.role as StaffRole,
        status: 'pending' as StaffStatus,
        createdAt: new Date(invitation.expiresAt)
      }));

    return [...members, ...invitations];
  }, [dentistByUserId, invitationsArray, membersArray]);

  const data = useMemo(() => {
    let rows =
      tabFilter === DEFAULT_TAB_FILTER
        ? allStaff
        : allStaff.filter((staff) => matchesStaffTabFilter(staff, tabFilter));

    const sort = props.tableSorting?.[0];
    if (sort?.id === 'status') {
      rows = [...rows].sort((a, b) => {
        const cmp = a.status.localeCompare(b.status);
        if (cmp !== 0) {
          return sort.desc ? -cmp : cmp;
        }

        return (a.name ?? '').localeCompare(b.name ?? '');
      });
    }

    return rows;
  }, [allStaff, props.tableSorting, tabFilter]);

  const openDeleteDialogFn = deleteStaffDialog.openDialog;
  const openDeleteDialog = useCallback(
    (staff: StaffMember) => {
      const deleteData: DeleteStaffData = {
        memberId: staff.memberId,
        odataUserId: staff.odataUserId,
        name: staff.name ?? '',
        email: staff.email ?? '',
        role: staff.role,
        status: staff.status as StaffDeleteStatus
      };
      openDeleteDialogFn(deleteData);
    },
    [openDeleteDialogFn]
  );

  const openEditDentistDialogFn = editDentistDialog.openDialog;
  const openEditDentistDialog = useCallback(
    (staff: StaffMember) => {
      if (staff.dentistId) {
        const editData: EditDentistData = {
          dentistId: staff.dentistId,
          userId: staff.odataUserId,
          name: staff.name ?? '',
          email: staff.email ?? '',
          image: staff.image ?? undefined,
          commissionRate: staff.commissionRate ?? 0,
          color: staff.color ?? '#4f46e5'
        };
        openEditDentistDialogFn(editData);

        return;
      }

      if (staff.role !== 'dentist' || isPromotingMember) {
        return;
      }

      void (async () => {
        try {
          const dentist = await promoteMemberFn({
            memberId: staff.memberId
          });
          const editData: EditDentistData = {
            dentistId: dentist.id,
            userId: dentist.userId,
            name: dentist.user.name,
            email: dentist.user.email,
            image: dentist.user.image ?? undefined,
            commissionRate: dentist.commissionRate ?? 0,
            color: dentist.color ?? '#4f46e5'
          };
          openEditDentistDialogFn(editData);
        } catch (error) {
          handleError(error);
        }
      })();
    },
    [isPromotingMember, openEditDentistDialogFn, promoteMemberFn]
  );

  const staffColumns = useStaffColumns();

  const tabs = useMemo<DataTableTabsConfig<StaffMember>>(
    () => ({
      field: 'role',
      tabs: [
        { label: t('staff.tabs.owner'), value: 'owner' },
        { label: t('staff.tabs.admin'), value: 'admin' },
        { label: t('staff.tabs.dentist'), value: 'dentist' },
        { label: t('staff.tabs.receptionist'), value: 'receptionist' }
      ]
    }),
    [t]
  );

  const openInviteDialog = inviteMemberDialog.openDialog;
  const action = useMemo(
    () => ({
      label: t('staff.action.inviteMember'),
      icon: UserPlusIcon,
      onClick: openInviteDialog
    }),
    [openInviteDialog, t]
  );

  const labels = useMemo(
    () => ({
      allTabLabel: t('staff.tabs.all'),
      entriesKey: 'staff.labels.entries',
      documentsKey: 'staff.labels.documents',
      entriesIcon: IdentificationBadgeIcon,
      emptyTitle: t('staff.labels.emptyMessage'),
      emptyDescription: t('staff.labels.emptyDescription'),
      emptyIcon: IdentificationBadgeIcon,
      searchPlaceholder: t('common.dataTable.searchPlaceholders.staff')
    }),
    [t]
  );

  const canDeleteStaffFn = deleteStaffDialog.canDeleteStaff;
  const rowActions: DataTableRowActionsConfig<StaffMember> = useMemo(
    () => ({
      mode: 'menu',
      enableRowContextMenu: true,
      menuWidthClassName: 'w-48',
      getActions: (staff) => {
        const canDelete = canDeleteStaffFn({
          memberId: staff.memberId,
          odataUserId: staff.odataUserId,
          name: staff.name ?? '',
          email: staff.email ?? '',
          role: staff.role,
          status: staff.status as StaffDeleteStatus
        });
        const isDentist = isStaffDentist(staff);

        return [
          ...(isDentist
            ? [
                {
                  key: 'editDentist',
                  label: t('staff.rowActions.editDentist'),
                  icon: PencilSimpleIcon,
                  onClick: () => openEditDentistDialog(staff)
                }
              ]
            : []),
          ...(canDelete
            ? [
                {
                  key: 'delete',
                  label: t('common.delete'),
                  icon: TrashIcon,
                  destructive: true,
                  onClick: () => openDeleteDialog(staff)
                }
              ]
            : [])
        ];
      }
    }),
    [canDeleteStaffFn, openDeleteDialog, openEditDentistDialog, t]
  );

  const handleRowClick = useCallback(
    (staff: StaffMember) => {
      if (staff.status !== 'active') {
        return;
      }

      if (canOpenOwnerDentistDialog(staff)) {
        openEditDentistDialog(staff);

        return;
      }

      if (staff.role === 'owner' || !canEditStaffPermissions) {
        return;
      }

      props.onActiveStaffClick?.(staff);
    },
    [canEditStaffPermissions, openEditDentistDialog, props.onActiveStaffClick]
  );

  const handleRowHover = useCallback(
    (staff: StaffMember) => {
      if (staff.status !== 'active') {
        return;
      }

      if (canOpenOwnerDentistDialog(staff)) {
        return;
      }

      if (staff.role === 'owner' || !canEditStaffPermissions) {
        return;
      }

      props.onActiveStaffHover?.(staff);
    },
    [canEditStaffPermissions, props.onActiveStaffHover]
  );

  const isRowClickable = useCallback(
    (staff: StaffMember) => {
      if (staff.status !== 'active') {
        return false;
      }

      if (canOpenOwnerDentistDialog(staff)) {
        return true;
      }

      return staff.role !== 'owner' && canEditStaffPermissions;
    },
    [canEditStaffPermissions]
  );

  return {
    columns: staffColumns,
    data,
    tabs,
    action,
    labels,
    rowActions,
    editStaffDialog,
    editDentistDialog,
    deleteStaffDialog,
    inviteMemberDialog,
    tabFilter,
    handleTabFilterChange: onTabFilterChange,
    isLoading: props.isLoading ?? false,
    isFetching:
      (props.isFetching ?? false) ||
      inviteMemberDialog.isMutating ||
      isPromotingMember,
    canEditStaffPermissions,
    onRowClick: handleRowClick,
    onRowHover: handleRowHover,
    isRowClickable
  };
}
