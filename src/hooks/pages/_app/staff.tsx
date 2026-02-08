import { useCallback, useEffect, useMemo } from 'react';

import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { DentistListResponse } from '@/api/dentists';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import {
  DotsThreeVerticalIcon,
  IdentificationBadgeIcon,
  TrashIcon,
  UserPlusIcon
} from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import {
  type DeleteStaffData,
  useDeleteStaffDialog
} from './staff/delete-staff-dialog';
import { useEditStaffDialog } from './staff/edit-staff-dialog';
import { useInviteMemberDialog } from './staff/invite-member-dialog';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import { usePermissions } from '@/hooks/common';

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

  const editStaffDialog = useEditStaffDialog({
    dentistsData: params.dentistsData ?? null
  });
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

  const dentistUserIdSet = useMemo(() => {
    const dentistsArray = Array.isArray(params.dentistsData?.data)
      ? params.dentistsData.data
      : [];
    return new Set(dentistsArray.map((dentist) => dentist.userId));
  }, [params.dentistsData]);

  const membersData: StaffMember[] = membersArray.map(
    (member: UseMembersData) => ({
      id: member.id,
      memberId: member.id,
      odataUserId: member.userId,
      name: member.user?.name ?? t('staff.defaults.name'),
      email: member.user?.email ?? '',
      image: member.user?.image ?? undefined,
      role: (member.role as StaffRole) ?? 'dentist',
      status: 'active' as StaffStatus,
      createdAt: new Date(member.createdAt)
    })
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

  const handleDeleteClick = (e: React.MouseEvent, staff: StaffMember) => {
    e.stopPropagation();
    const deleteData: DeleteStaffData = {
      memberId: staff.memberId,
      odataUserId: staff.odataUserId,
      name: staff.name,
      email: staff.email,
      role: staff.role
    };
    deleteStaffDialog.openDialog(deleteData);
  };

  const handleOpenPermissionsClick = (
    e: React.MouseEvent,
    staff: StaffMember
  ) => {
    e.stopPropagation();
    if (staff.status === 'pending' || staff.role === 'owner') {
      return;
    }
    navigate({
      to: '/staff/$memberId',
      params: { memberId: staff.memberId }
    });
  };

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
      meta: { align: 'center' },
      cell: (info) => {
        const staff = info.row.original;
        const isAlsoDentist =
          staff.role !== 'dentist' && dentistUserIdSet.has(staff.odataUserId);
        const rolesToShow: StaffRole[] = isAlsoDentist
          ? [staff.role, 'dentist']
          : [staff.role];
        return (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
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
    meta: { align: 'end' },
    cell: (info) => {
      const staff = info.row.original;
      const canOpenPermissions =
        canReadStaff && staff.status !== 'pending' && staff.role !== 'owner';
      const canDelete = deleteStaffDialog.canDeleteStaff({
        memberId: staff.memberId,
        odataUserId: staff.odataUserId,
        name: staff.name,
        email: staff.email,
        role: staff.role
      });
      if (!canOpenPermissions && !canDelete) {
        return null;
      }
      return (
        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="ghost"
                size="equal"
                className="size-9"
                aria-label={t('common.menu')}
              />
            }
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <DotsThreeVerticalIcon className="size-5" />
          </MenuTrigger>
          <MenuPopup align="end" className="w-48">
            {canOpenPermissions && (
              <MenuItem
                className="cursor-pointer"
                onClick={(event) => handleOpenPermissionsClick(event, staff)}
              >
                <IdentificationBadgeIcon className="size-4" />
                {t('staffPermissions.title')}
              </MenuItem>
            )}
            {canDelete && (
              <MenuItem
                className="cursor-pointer"
                variant="destructive"
                onClick={(event) => handleDeleteClick(event, staff)}
              >
                <TrashIcon className="size-4" />
                {t('common.delete')}
              </MenuItem>
            )}
          </MenuPopup>
        </Menu>
      );
    }
  };

  const columns: ColumnDef<StaffMember>[] =
    canReadStaff || deleteStaffDialog.canManageStaff
      ? [...baseColumns, actionsColumn]
      : baseColumns;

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

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    editStaffDialog,
    deleteStaffDialog,
    inviteMemberDialog,
    tabFilter,
    handleTabFilterChange,
    customFilterFn,
    searchFields,
    isFetching: params.isFetching ?? false,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting,
    serverPagination: params.serverPagination
  };
}
