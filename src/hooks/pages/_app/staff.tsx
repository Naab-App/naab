import { useCallback, useMemo } from 'react';
import type {
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { resolveInviteIntendedRole } from '@/api/clinics/cache-utils';
import type { DentistListResponse } from '@/api/dentists/types';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import type { StaffSearch } from '@/schemas/routes/_app/staff';
import {
  IdentificationBadgeIcon,
  PencilSimpleIcon,
  TrashIcon,
  UserPlusIcon
} from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { DATA_TABLE_SKELETONS } from '@/components/common/data-table/data-table-skeleton-presets';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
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

type StaffTabFilter = Exclude<StaffSearch['tab'], undefined>;

const DEFAULT_TAB_FILTER: StaffTabFilter = 'all';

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

type StaffDeleteStatus = 'active' | 'pending';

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

interface UseStaffOptions {
  membersData: UseMembersData[] | unknown;
  invitationsData: UseInvitationsData[] | unknown;
  dentistsData?: DentistListResponse | null;
  isLoading?: boolean;
  isFetching?: boolean;
}

function matchesStaffTabFilter(
  staff: StaffMember,
  tabFilter: StaffTabFilter
): boolean {
  if (tabFilter === DEFAULT_TAB_FILTER) {
    return true;
  }

  if (tabFilter === 'dentist') {
    return staff.role === 'dentist' || Boolean(staff.dentistId);
  }

  return staff.role === tabFilter;
}

export type StaffHook = ReturnType<typeof useStaff>;

export function useStaff(options: UseStaffOptions) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/staff' });
  const tabFilter = (tab ?? DEFAULT_TAB_FILTER) as StaffTabFilter;
  const locale = i18n.language as 'ar' | 'en';
  const dateLocale = locale === 'ar' ? ar : enUS;

  const { hasPermission } = usePermissions();
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);
  const canUpdateDentist = hasPermission(PERMISSIONS.DENTISTS_UPDATE);

  const editStaffDialog = useEditStaffDialog({
    dentistsData: options.dentistsData ?? null
  });
  const editDentistDialog = useEditDentistDialog();
  const deleteStaffDialog = useDeleteStaffDialog();
  const inviteMemberDialog = useInviteMemberDialog();

  const membersArray = Array.isArray(options.membersData)
    ? options.membersData
    : [];

  const invitationsArray = Array.isArray(options.invitationsData)
    ? options.invitationsData
    : [];

  const dentistByUserId = useMemo(() => {
    const dentistsArray = Array.isArray(options.dentistsData?.data)
      ? options.dentistsData.data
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
  }, [options.dentistsData]);

  const dentistUserIdSet = useMemo(
    () => new Set(dentistByUserId.keys()),
    [dentistByUserId]
  );

  const allStaff: StaffMember[] = useMemo(() => {
    const members: StaffMember[] = membersArray.map(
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

    const memberEmailSet = new Set(members.map((m) => m.email.toLowerCase()));

    const invitations: StaffMember[] = invitationsArray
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
        role: resolveInviteIntendedRole(invitation) as StaffRole,
        status: 'pending' as StaffStatus,
        createdAt: new Date(invitation.expiresAt)
      }));

    return [...members, ...invitations];
  }, [dentistByUserId, invitationsArray, membersArray, t]);

  const data = useMemo(() => {
    if (tabFilter === DEFAULT_TAB_FILTER) {
      return allStaff;
    }

    return allStaff.filter((staff) => matchesStaffTabFilter(staff, tabFilter));
  }, [allStaff, tabFilter]);

  const openDeleteDialogFn = deleteStaffDialog.openDialog;
  const openDeleteDialog = useCallback(
    (staff: StaffMember) => {
      const deleteData: DeleteStaffData = {
        memberId: staff.memberId,
        odataUserId: staff.odataUserId,
        name: staff.name,
        email: staff.email,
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
      openEditDentistDialogFn(editData);
    },
    [canUpdateDentist, openEditDentistDialogFn]
  );

  const columns = useMemo<ColumnDef<StaffMember>[]>(() => {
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
          ...DATA_TABLE_SKELETONS.avatarText()
        },
        cell: (info) => {
          const staff = info.row.original;

          return (
            <div className="flex items-center gap-3">
              <UserAvatar name={staff.name} imageUrl={staff.image} size="md" />
              <div className="flex flex-col min-w-0">
                <TruncateText className="font-medium text-text-primary w-fit">
                  {staff.name}
                </TruncateText>
                <TruncateText className="text-sm text-text-secondary">
                  {staff.email}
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
          ...DATA_TABLE_SKELETONS.badge(['6rem'])
        },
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
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.badge(['5rem'])
        },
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
      ...(canReadDentists
        ? [
            {
              accessorKey: 'commissionRate',
              header: t('staff.columns.commission'),
              meta: {
                align: 'center',
                ...DATA_TABLE_SKELETONS.number()
              },
              cell: (info: { row: { original: StaffMember } }) => {
                const staff = info.row.original;
                const isDentist = Boolean(staff.dentistId);

                return (
                  <span className="text-text-secondary text-sm">
                    {isDentist && typeof staff.commissionRate === 'number'
                      ? `${staff.commissionRate}%`
                      : '-'}
                  </span>
                );
              }
            } as ColumnDef<StaffMember>
          ]
        : []),
      {
        accessorKey: 'createdAt',
        header: t('staff.columns.joinedAt'),
        meta: {
          align: 'center',
          ...DATA_TABLE_SKELETONS.text(['5.75rem'])
        },
        cell: (info) => {
          const staff = info.row.original;

          if (staff.status === 'pending') {
            return <span className="text-text-secondary text-sm">-</span>;
          }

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

    return [
      ...baseColumns,
      {
        id: 'actions',
        header: '',
        meta: {
          align: 'end',
          ...DATA_TABLE_SKELETONS.iconActions()
        }
      } as ColumnDef<StaffMember>
    ];
  }, [canReadDentists, dateLocale, dentistUserIdSet, t]);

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
      onClick: openInviteDialog,
      permission: PERMISSIONS.ROLES_CREATE
    }),
    [openInviteDialog, t]
  );

  const labels = useMemo(
    () => ({
      allTabLabel: t('staff.tabs.all'),
      entriesKey: 'staff.labels.entries',
      documentsKey: 'staff.labels.documents',
      entriesIcon: IdentificationBadgeIcon,
      previousLabel: t('staff.labels.previous'),
      nextLabel: t('staff.labels.next'),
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
          name: staff.name,
          email: staff.email,
          role: staff.role,
          status: staff.status as StaffDeleteStatus
        });
        const isDentist = Boolean(staff.dentistId);
        const canEditDentist = isDentist && canUpdateDentist;

        return [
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
      canDeleteStaffFn,
      canUpdateDentist,
      openDeleteDialog,
      openEditDentistDialog,
      t
    ]
  );

  const handleTabFilterChange = useCallback(
    (value: string) => {
      navigate({
        to: '/staff',
        search: (prev) => ({
          ...prev,
          tab:
            value === DEFAULT_TAB_FILTER
              ? undefined
              : (value as StaffSearch['tab'])
        })
      });
    },
    [navigate]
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
    isLoading: options.isLoading ?? false,
    isFetching: (options.isFetching ?? false) || inviteMemberDialog.isMutating,
    onRowClick: canUpdateDentist ? handleRowClick : undefined
  };
}
