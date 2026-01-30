import { useCallback, useMemo } from 'react';

import type { DataTableFiltersConfig } from '@/@types/common/data-table-filters';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { DentistListResponse } from '@/api/dentists';
import type { StaffRole } from '@/schemas/pages/_app/staff/edit-staff-dialog';
import { PencilSimpleIcon, UserIcon } from '@phosphor-icons/react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import {
  type EditDentistData,
  useEditDentistDialog
} from './dentists/edit-dentist-dialog';
import {
  type EditStaffData,
  useEditStaffDialog
} from './staff/edit-staff-dialog';
import { CopyableText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import type { DentistTabFilter } from '@/schemas/routes/_app/dentists';
import { cn } from '@/utils/common';

export interface Dentist {
  id: string;
  odataId: string;
  odataUserId: string;
  name: string;
  phone: string;
  email: string;
  commissionRate: number;
  hasCommission: boolean;
  avatar?: string;
}

interface MemberData {
  id: string;
  userId: string;
  role: string;
  user?: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
  };
}

interface UseDentistsParams {
  dentistsData: DentistListResponse;
  membersData: MemberData[] | unknown;
  onSearchChange?: (value: string) => void;
  onSortingChange?: (sorting: SortingState) => void;
  initialSorting?: SortingState;
  tabFilter?: DentistTabFilter;
  onTabFilterChange?: (value: DentistTabFilter) => void;
}

export type DentistsHook = ReturnType<typeof useDentists>;

export function useDentists(params: UseDentistsParams) {
  const { t } = useTranslation();

  const editDentistDialog = useEditDentistDialog();
  const editStaffDialog = useEditStaffDialog({ dentistsData: params.dentistsData });
  const { hasPermission } = usePermissions();

  const canUpdateDentist = hasPermission(PERMISSIONS.DENTISTS_UPDATE);
  const canUpdateRoles = hasPermission(PERMISSIONS.ROLES_UPDATE);

  const membersArray = useMemo(
    () =>
      Array.isArray(params.membersData)
        ? (params.membersData as MemberData[])
        : [],
    [params.membersData]
  );

  const memberByUserId = useMemo(() => {
    return new Map(membersArray.map((member) => [member.userId, member]));
  }, [membersArray]);

  const data: Dentist[] =
    params.dentistsData.data?.map((dentist) => {
      const name = dentist.user.name?.trim() || t('dentists.defaults.name');
      const commissionRate = dentist.commissionRate ?? 100;
      return {
        id: dentist.id,
        odataId: dentist.id,
        odataUserId: dentist.userId,
        name,
        phone: dentist.phone ?? '',
        email: dentist.user.email ?? '',
        commissionRate,
        hasCommission: commissionRate < 100,
        avatar: dentist.user.image ?? undefined
      };
    }) ?? [];

  const canViewCommission = canUpdateDentist;

  const columns: ColumnDef<Dentist>[] = [
    {
      accessorKey: 'name',
      header: t('dentists.columns.name'),
      meta: { align: 'left' },
      cell: (info) => {
        const dentist = info.row.original;
        return (
          <div className="flex items-center gap-3">
            <UserAvatar
              name={dentist.name}
              imageUrl={dentist.avatar}
              size="md"
            />
            <span className="font-medium text-text-primary">
              {dentist.name}
            </span>
          </div>
        );
      }
    },
    {
      accessorKey: 'phone',
      header: t('dentists.columns.contact'),
      meta: { align: 'center' },
      cell: (info) => {
        const dentist = info.row.original;
        const phoneValue = dentist.phone.trim();
        const emailValue = dentist.email.trim();
        const hasPhone = Boolean(phoneValue);
        const hasEmail = Boolean(emailValue);
        return (
          <div className="flex flex-col items-center gap-1 text-center">
            {hasPhone ? (
              <CopyableText
                value={phoneValue}
                textClassName={cn('text-text-primary font-medium')}
              />
            ) : null}
            {hasEmail ? (
              <CopyableText
                value={emailValue}
                textClassName={cn('text-xs text-text-state-primary')}
              />
            ) : null}
            {!hasPhone && !hasEmail ? (
              <span className="text-text-tertiary font-normal">-</span>
            ) : null}
          </div>
        );
      }
    },
    ...(canViewCommission
      ? [
        {
          accessorKey: 'commissionRate',
          header: t('dentists.columns.commissionRate'),
          meta: { align: 'center', hideOnMobile: true },
          cell: (info: { getValue: <T>() => T }) => {
            const rate = info.getValue<number>();
            return (
              <span className="text-text-primary font-medium">{rate}%</span>
            );
          }
        } as ColumnDef<Dentist>
      ]
      : [])
  ];

  const tabs: DataTableTabsConfig<Dentist> = {
    field: 'hasCommission',
    tabs: [
      { label: t('dentists.tabs.withCommission'), value: 'with_commission' },
      {
        label: t('dentists.tabs.withoutCommission'),
        value: 'without_commission'
      }
    ]
  };

  const labels = {
    allTabLabel: t('dentists.tabs.all'),
    entriesKey: 'dentists.labels.entries',
    entriesIcon: UserIcon,
    previousLabel: t('dentists.labels.previous'),
    nextLabel: t('dentists.labels.next'),
    emptyTitle: t('dentists.labels.emptyMessage'),
    emptyDescription: t('dentists.labels.emptyDescription'),
    emptyIcon: UserIcon
  };

  const filtersConfig: DataTableFiltersConfig = useMemo(
    () => ({
      searchFields: ['name', 'email', 'phone'],
      searchPlaceholder: t('common.dataTable.searchPlaceholder'),
      filters: []
    }),
    [t]
  );

  const handleEditStaffClick = useCallback(
    (e: React.MouseEvent, dentist: Dentist) => {
      e.stopPropagation();
      const member = memberByUserId.get(dentist.odataUserId);
      if (!member) return;
      const editData: EditStaffData = {
        memberId: member.id,
        userId: member.userId,
        name: dentist.name,
        email: dentist.email,
        image: dentist.avatar,
        currentRole: (member.role as StaffRole) ?? 'dentist',
        isDentist: true,
        dentistId: dentist.odataId
      };
      editStaffDialog.openDialog(editData);
    },
    [memberByUserId, editStaffDialog]
  );

  const actionsColumn: ColumnDef<Dentist> = {
    id: 'actions',
    header: '',
    meta: { align: 'center' },
    cell: (info) => {
      const dentist = info.row.original;
      const member = memberByUserId.get(dentist.odataUserId);
      if (!member) return null;
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="equal"
              className="size-9"
              onClick={(e) => handleEditStaffClick(e, dentist)}
            >
              <PencilSimpleIcon className="size-5" weight="regular" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            {t('dentists.actions.editStaff')}
          </TooltipContent>
        </Tooltip>
      );
    }
  };

  const columnsWithActions: ColumnDef<Dentist>[] = canUpdateRoles
    ? [...columns, actionsColumn]
    : columns;

  const handleRowClick = useCallback(
    (dentist: Dentist) => {
      if (!canUpdateDentist) {
        return;
      }
      const editData: EditDentistData = {
        dentistId: dentist.odataId,
        userId: dentist.odataUserId,
        name: dentist.name,
        email: dentist.email,
        commissionRate: dentist.commissionRate
      };
      editDentistDialog.openDialog(editData);
    },
    [editDentistDialog, canUpdateDentist]
  );

  const { onTabFilterChange } = params;
  const handleTabFilterChange = useCallback(
    (value: DentistTabFilter) => {
      onTabFilterChange?.(value);
    },
    [onTabFilterChange]
  );

  return {
    columns: columnsWithActions,
    data,
    tabs,
    labels,
    filtersConfig,
    editDentistDialog,
    editStaffDialog,
    tabFilter: params.tabFilter ?? 'all',
    handleTabFilterChange,
    handleRowClick,
    onSearchChange: params.onSearchChange,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting
  };
}
