import { useCallback, useEffect, useMemo } from 'react';
import type {
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { DentistListResponse } from '@/api/dentists/types';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import {
  IdentificationBadgeIcon,
  PencilSimpleIcon,
  TrashIcon,
  UserPlusIcon
} from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import { usePermissions } from '@/hooks/common/use-permissions';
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

const DEFAULT_TAB_FILTER = 'all';

export type StaffStatus = 'active' | 'pending';

export interface StaffMember {
  id: string;
  memberId: string;
  odataUserId: string;
  name: string;
  email: string;
  image?: string;
  role: StaffRole;
  status: StaffStatus;
  createdAt: Date;
  dentistId?: string;
  commissionRate?: number;
  color?: string;
}

interface UseMembersData {
  id: string;
  userId: string;
  role: string;
  createdAt: Date;
  user?: {
    id: string;
    name: string;
    email: string;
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

interface UseStaffParams {
  membersData: UseMembersData[] | unknown;
  invitationsData: UseInvitationsData[] | unknown;
  dentistsData?: DentistListResponse | null;
  isFetching?: boolean;
  onSortingChange?: (sorting: SortingState) => void;
  initialSorting?: SortingState;
  serverPagination?: ServerPaginationConfig;
}

export type StaffHook = ReturnType<typeof useStaff>;

export function useStaff(params: UseStaffParams) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/staff' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const locale = i18n.language as 'ar' | 'en';
  const dateLocale = locale === 'ar' ? ar : enUS;

  const { hasPermission } = usePermissions();
  const canReadStaff = hasPermission(PERMISSIONS.STAFF_READ);
  const canUpdateDentist = hasPermission(PERMISSIONS.DENTISTS_UPDATE);

  const editStaffDialog = useEditStaffDialog({
    dentistsData: params.dentistsData ?? null
  });
  const editDentistDialog = useEditDentistDialog();
  const deleteStaffDialog = useDeleteStaffDialog();
  const inviteMemberDialog = useInviteMemberDialog();

  const roleMeta: Record<
    StaffRole,
    { label: string; variant: 'default' | 'success' | 'warning' | 'secondary' }
  > = {
    owner: {
      label: t('staff.roles.owner'),
      variant: 'default'
    },
    admin: {
      label: t('staff.roles.admin'),
      variant: 'secondary'
    },
    dentist: {
      label: t('staff.roles.dentist'),
      variant: 'success'
    },
    receptionist: {
      label: t('staff.roles.receptionist'),
      variant: 'warning'
    },
    member: {
      label: t('staff.roles.member'),
      variant: 'secondary'
    }
  };

  const statusMeta: Record<
    StaffStatus,
    { label: string; variant: 'default' | 'success' | 'warning' | 'secondary' }
  > = {
    active: {
      label: t('staff.status.active'),
      variant: 'success'
    },
    pending: {
      label: t('staff.status.pending'),
      variant: 'warning'
    }
  };

  const membersArray = Array.isArray(params.membersData)
    ? params.membersData
    : [];

  const invitationsArray = Array.isArray(params.invitationsData)
    ? params.invitationsData
    : [];

  const dentistByUserId = useMemo(() => {
    const dentistsArray = Array.isArray(params.dentistsData?.data)
      ? params.dentistsData.data
      : [];
    const map = new Map<
      string,
      { id: string; commissionRate: number; color: string }
    >();
    for (const d of dentistsArray) {
      map.set(d.userId, {
        id: d.id,
        commissionRate: d.commissionRate ?? 0,
        color: d.color ?? '#4f46e5'
      });
    }

    return map;
  }, [params.dentistsData]);

  const dentistUserIdSet = useMemo(
    () => new Set(dentistByUserId.keys()),
    [dentistByUserId]
  );

  const membersData: StaffMember[] = membersArray.map(
    (member: UseMembersData) => {
      const dentistMeta = dentistByUserId.get(member.userId);

      return {
        id: member.id,
        memberId: member.id,
        odataUserId: member.userId,
        name: member.user?.name ?? t('staff.defaults.name'),
        email: member.user?.email ?? '',
        image: member.user?.image ?? undefined,
        role: (member.role as StaffRole) ?? 'dentist',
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

  const memberEmailSet = new Set(membersData.map((m) => m.email.toLowerCase()));

  const invitationsData: StaffMember[] = invitationsArray
    .filter((invitation: UseInvitationsData) => {
      if (invitation.status !== 'pending') return false;
      if (memberEmailSet.has(invitation.email.toLowerCase())) return false;

      return true;
    })
    .map((invitation: UseInvitationsData) => ({
      id: invitation.id,
      memberId: invitation.id,
      odataUserId: '',
      name: t('staff.defaults.pendingName'),
      email: invitation.email,
      image: undefined,
      role: (invitation.role as StaffRole) ?? 'member',
      status: 'pending' as StaffStatus,
      createdAt: new Date(invitation.expiresAt)
    }));

  const data: StaffMember[] = [...membersData, ...invitationsData];

  const openDeleteDialog = useCallback(
    (staff: StaffMember) => {
      const deleteData: DeleteStaffData = {
        memberId: staff.memberId,
        odataUserId: staff.odataUserId,
        name: staff.name,
        email: staff.email,
        role: staff.role
      };
      deleteStaffDialog.openDialog(deleteData);
    },
    [deleteStaffDialog]
  );

  const openPermissions = useCallback(
    (staff: StaffMember) => {
      if (staff.status === 'pending' || staff.role === 'owner') {
        return;
      }
      navigate({
        to: '/staff/$memberId',
        params: { memberId: staff.memberId }
      });
    },
    [navigate]
  );

  const openEditDentistDialog = useCallback(
    (staff: StaffMember) => {
      if (!staff.dentistId || !canUpdateDentist) {
        return;
      }
      const editData: EditDentistData = {
        dentistId: staff.dentistId,
        userId: staff.odataUserId,
        name: staff.name,
        email: staff.email,
        image: staff.image,
        commissionRate: staff.commissionRate ?? 0,
        color: staff.color ?? '#4f46e5'
      };
      editDentistDialog.openDialog(editData);
    },
    [canUpdateDentist, editDentistDialog]
  );

  const baseColumns: ColumnDef<StaffMember>[] = [
    {
      accessorKey: 'name',
      header: t('staff.columns.name'),
      meta: { align: 'start' },
      cell: (info) => {
        const staff = info.row.original;

        return (
          <div className="flex items-center gap-3">
            <UserAvatar name={staff.name} imageUrl={staff.image} size="md" />
            <div className="flex flex-col">
              <span className="font-medium text-text-primary">
                {staff.name}
              </span>
              <span className="text-sm text-text-secondary">{staff.email}</span>
            </div>
          </div>
        );
      }
    },
    {
      accessorKey: 'role',
      header: t('staff.columns.role'),
      meta: { align: 'start' },
      cell: (info) => {
        const staff = info.row.original;
        const isAlsoDentist =
          staff.role !== 'dentist' && dentistUserIdSet.has(staff.odataUserId);
        const rolesToShow: StaffRole[] = isAlsoDentist
          ? [staff.role, 'dentist']
          : [staff.role];

        return (
          <div className="flex flex-wrap items-center justify-start gap-1.5">
            {rolesToShow.map((roleKey) => {
              const meta = roleMeta[roleKey] ?? roleMeta.dentist;

              return (
                <Badge
                  key={`${staff.id}-${roleKey}`}
                  variant={meta.variant}
                  className="capitalize"
                >
                  {meta.label}
                </Badge>
              );
            })}
          </div>
        );
      }
    },
    {
      accessorKey: 'status',
      header: t('staff.columns.status'),
      meta: { align: 'center' },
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
    ...(canUpdateDentist
      ? [
          {
            accessorKey: 'commissionRate',
            header: t('staff.columns.commission'),
            meta: { align: 'center', hideOnMobile: true },
            cell: (info: { row: { original: StaffMember } }) => {
              const staff = info.row.original;
              const rate = staff.commissionRate;

              return (
                <span className="text-text-secondary text-sm">
                  {typeof rate === 'number' ? `${rate}%` : '-'}
                </span>
              );
            }
          } as ColumnDef<StaffMember>
        ]
      : []),
    {
      accessorKey: 'createdAt',
      header: t('staff.columns.joinedAt'),
      meta: { align: 'center' },
      cell: (info) => {
        const staff = info.row.original;

        return (
          <span className="text-text-secondary text-sm">
            {formatDistanceToNow(staff.createdAt, {
              addSuffix: true,
              locale: dateLocale
            })}
          </span>
        );
      }
    }
  ];

  const actionsColumn: ColumnDef<StaffMember> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' }
  };

  const columns: ColumnDef<StaffMember>[] = [...baseColumns, actionsColumn];

  const tabs: DataTableTabsConfig<StaffMember> = {
    field: 'role',
    tabs: [
      { label: t('staff.tabs.owner'), value: 'owner' },
      { label: t('staff.tabs.admin'), value: 'admin' },
      { label: t('staff.tabs.dentist'), value: 'dentist' },
      { label: t('staff.tabs.receptionist'), value: 'receptionist' }
    ]
  };

  const action = {
    label: t('staff.action.inviteMember'),
    icon: UserPlusIcon,
    onClick: inviteMemberDialog.openDialog,
    permission: PERMISSIONS.ROLES_CREATE
  };

  const labels = {
    allTabLabel: t('staff.tabs.all'),
    entriesKey: 'staff.labels.entries',
    documentsKey: 'staff.labels.documents',
    entriesIcon: IdentificationBadgeIcon,
    previousLabel: t('staff.labels.previous'),
    nextLabel: t('staff.labels.next'),
    emptyTitle: t('staff.labels.emptyMessage'),
    emptyDescription: t('staff.labels.emptyDescription'),
    emptyIcon: IdentificationBadgeIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholder')
  };

  const rowActions: DataTableRowActionsConfig<StaffMember> = useMemo(
    () => ({
      mode: 'menu',
      enableRowContextMenu: true,
      menuWidthClassName: 'w-48',
      getActions: (staff) => {
        const canOpenPermissions =
          canReadStaff && staff.status !== 'pending' && staff.role !== 'owner';
        const canDelete = deleteStaffDialog.canDeleteStaff({
          memberId: staff.memberId,
          odataUserId: staff.odataUserId,
          name: staff.name,
          email: staff.email,
          role: staff.role
        });
        const isDentist = Boolean(staff.dentistId);
        const canEditDentist = isDentist && canUpdateDentist;

        return [
          ...(canOpenPermissions
            ? [
                {
                  key: 'permissions',
                  label: t('staffPermissions.title'),
                  icon: IdentificationBadgeIcon,
                  onClick: () => openPermissions(staff)
                }
              ]
            : []),
          ...(canEditDentist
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
    [
      canReadStaff,
      canUpdateDentist,
      deleteStaffDialog,
      openDeleteDialog,
      openEditDentistDialog,
      openPermissions,
      t
    ]
  );

  const searchFields: (keyof StaffMember)[] = ['name', 'email'];

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/staff',
      search: { tab: DEFAULT_TAB_FILTER },
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = (value: string) => {
    navigate({
      to: '/staff',
      search: { tab: value as typeof DEFAULT_TAB_FILTER }
    });
  };

  const customFilterFn = useCallback(
    (item: StaffMember, filterValue: string) => {
      if (filterValue === 'all') return true;
      if (filterValue === 'pending') return item.status === 'pending';

      return item.role === filterValue;
    },
    []
  );

  const handleRowClick = useCallback(
    (staff: StaffMember) => {
      if (staff.dentistId && canUpdateDentist) {
        openEditDentistDialog(staff);
      }
    },
    [canUpdateDentist, openEditDentistDialog]
  );

  return {
    columns,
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
    handleTabFilterChange,
    customFilterFn,
    searchFields,
    isFetching: params.isFetching ?? false,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting,
    serverPagination: params.serverPagination,
    onRowClick: canUpdateDentist ? handleRowClick : undefined
  };
}
