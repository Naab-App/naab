import { useCallback, useEffect } from 'react';

import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { IdentificationBadgeIcon } from '@phosphor-icons/react';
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
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

const DEFAULT_TAB_FILTER = 'all';

export interface StaffMember {
  id: string;
  memberId: string;
  odataUserId: string;
  name: string;
  email: string;
  image?: string;
  role: StaffRole;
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

interface UseStaffParams {
  membersData: UseMembersData[] | unknown;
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

  const membersArray = Array.isArray(params.membersData)
    ? params.membersData
    : [];

  const data: StaffMember[] = membersArray.map((member: UseMembersData) => ({
    id: member.id,
    memberId: member.id,
    odataUserId: member.userId,
    name: member.user?.name ?? t('staff.defaults.name'),
    email: member.user?.email ?? '',
    image: member.user?.image ?? undefined,
    role: (member.role as StaffRole) ?? 'dentist',
    createdAt: new Date(member.createdAt)
  }));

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
      { label: t('staff.tabs.member'), value: 'member' }
    ]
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

  const handleRowClick = useCallback(
    (staff: StaffMember) => {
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
    labels,
    editStaffDialog,
    tabFilter,
    handleTabFilterChange,
    handleRowClick
  };
}
