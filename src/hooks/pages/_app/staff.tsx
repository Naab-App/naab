import { useCallback, useEffect } from 'react';

import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { IdentificationBadgeIcon, UserPlusIcon } from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import {
  type EditStaffData,
  useEditStaffDialog
} from './staff/edit-staff-dialog';
import { useInviteMemberDialog } from './staff/invite-member-dialog';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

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
}

export type StaffHook = ReturnType<typeof useStaff>;

export function useStaff(params: UseStaffParams) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/staff' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const locale = i18n.language as 'ar' | 'en';
  const dateLocale = locale === 'ar' ? ar : enUS;

  const editStaffDialog = useEditStaffDialog();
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

  const memberEmailSet = new Set(
    membersData.map((m) => m.email.toLowerCase())
  );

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

  const columns: ColumnDef<StaffMember>[] = [
    {
      accessorKey: 'name',
      header: t('staff.columns.name'),
      meta: { align: 'left' },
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
        const meta = roleMeta[staff.role] ?? roleMeta.dentist;
        return (
          <Badge variant={meta.variant} className="capitalize">
            {meta.label}
          </Badge>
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

  const tabs: DataTableTabsConfig<StaffMember> = {
    field: 'role',
    tabs: [
      { label: t('staff.tabs.owner'), value: 'owner' },
      { label: t('staff.tabs.admin'), value: 'admin' },
      { label: t('staff.tabs.dentist'), value: 'dentist' },
      { label: t('staff.tabs.receptionist'), value: 'receptionist' },
      { label: t('staff.tabs.member'), value: 'member' },
      { label: t('staff.tabs.pending'), value: 'pending' }
    ]
  };

  const action = {
    label: t('staff.action.inviteMember'),
    icon: UserPlusIcon,
    onClick: inviteMemberDialog.openDialog
  };

  const labels = {
    allTabLabel: t('staff.tabs.all'),
    entriesLabel: t('staff.labels.entries'),
    entriesIcon: IdentificationBadgeIcon,
    previousLabel: t('staff.labels.previous'),
    nextLabel: t('staff.labels.next'),
    emptyTitle: t('staff.labels.emptyMessage'),
    emptyDescription: t('staff.labels.emptyDescription'),
    emptyIcon: IdentificationBadgeIcon
  };

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/staff',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = (value: string) => {
    navigate({ to: '/staff', search: (prev) => ({ ...prev, tab: value }) });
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
      if (staff.status === 'pending') {
        return;
      }
      if (!editStaffDialog.isOwner) {
        return;
      }
      if (staff.role === 'owner') {
        toast.error(t('staff.editStaffDialog.cannotEditOwnerRole'));
        return;
      }
      if (staff.role === 'dentist') {
        toast.error(t('staff.editStaffDialog.cannotEditDentistRole'));
        return;
      }
      const editData: EditStaffData = {
        memberId: staff.memberId,
        userId: staff.odataUserId,
        name: staff.name,
        email: staff.email,
        image: staff.image,
        currentRole: staff.role
      };
      editStaffDialog.openDialog(editData);
    },
    [editStaffDialog, t]
  );

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    editStaffDialog,
    inviteMemberDialog,
    tabFilter,
    handleTabFilterChange,
    handleRowClick,
    customFilterFn
  };
}
