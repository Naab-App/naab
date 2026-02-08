import { useCallback, useMemo } from 'react';

import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { DataTableFiltersConfig } from '@/@types/common/data-table-filters';
import type { DentistListResponse } from '@/api/dentists';
import type { DentistTabFilter } from '@/schemas/routes/_app/dentists';
import {
  DotsThreeVerticalIcon,
  PencilSimpleIcon,
  TrashIcon,
  UserIcon
} from '@phosphor-icons/react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import { useDeleteDentistDialog } from './dentists/delete-dentist-dialog';
import {
  type EditDentistData,
  useEditDentistDialog
} from './dentists/edit-dentist-dialog';
import { useEditStaffDialog } from './staff/edit-staff-dialog';
import { CopyableText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@/components/ui/menu';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import { usePermissions } from '@/hooks/common';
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
  color: string;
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
  isFetching?: boolean;
  onSearchChange?: (value: string) => void;
  onSortingChange?: (sorting: SortingState) => void;
  initialSorting?: SortingState;
  tabFilter?: DentistTabFilter;
  onTabFilterChange?: (value: DentistTabFilter) => void;
  serverPagination?: ServerPaginationConfig;
}

export type DentistsHook = ReturnType<typeof useDentists>;

export function useDentists(params: UseDentistsParams) {
  const { t } = useTranslation();

  const editDentistDialog = useEditDentistDialog();
  const deleteDentistDialog = useDeleteDentistDialog();
  const editStaffDialog = useEditStaffDialog({
    dentistsData: params.dentistsData
  });
  const { hasPermission } = usePermissions();

  const canUpdateDentist = hasPermission(PERMISSIONS.DENTISTS_UPDATE);
  const canDeleteDentist = hasPermission(PERMISSIONS.DENTISTS_DELETE);

  const data: Dentist[] =
    params.dentistsData.data?.map((dentist) => {
      const name = dentist.user.name?.trim() || t('dentists.defaults.name');
      const commissionRate = dentist.commissionRate ?? 0;
      return {
        id: dentist.id,
        odataId: dentist.id,
        odataUserId: dentist.userId,
        name,
        phone: dentist.phone ?? '',
        email: dentist.user.email ?? '',
        commissionRate,
        hasCommission: commissionRate > 0,
        avatar: dentist.user.image ?? undefined,
        color: dentist.color
      };
    }) ?? [];

  const canViewCommission = canUpdateDentist;

  const openEditDialog = useCallback(
    (dentist: Dentist) => {
      const editData: EditDentistData = {
        dentistId: dentist.odataId,
        userId: dentist.odataUserId,
        name: dentist.name,
        email: dentist.email,
        image: dentist.avatar,
        commissionRate: dentist.commissionRate,
        color: dentist.color
      };
      editDentistDialog.openDialog(editData);
    },
    [editDentistDialog]
  );

  const handleEditClick = useCallback(
    (dentist: Dentist, event: React.MouseEvent) => {
      event.stopPropagation();
      openEditDialog(dentist);
    },
    [openEditDialog]
  );

  const handleDeleteClick = useCallback(
    (dentist: Dentist, event: React.MouseEvent) => {
      event.stopPropagation();
      deleteDentistDialog.openDialog({ id: dentist.odataId, name: dentist.name });
    },
    [deleteDentistDialog]
  );

  const baseColumns: ColumnDef<Dentist>[] = [
    {
      accessorKey: 'name',
      header: t('dentists.columns.name'),
      meta: { align: 'start' },
      cell: (info) => {
        const dentist = info.row.original;
        return (
          <div className="flex items-center gap-3">
            <UserAvatar
              name={dentist.name}
              imageUrl={dentist.avatar}
              size="md"
              style={{ backgroundColor: dentist.color }}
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
          <div className="flex flex-col items-center text-center">
            {hasPhone ? (
              <CopyableText
                value={phoneValue}
                textClassName={cn('text-text-primary font-medium')}
              />
            ) : null}
            {hasEmail ? (
              <CopyableText
                value={emailValue}
                textClassName={cn('text-sm text-text-state-primary')}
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

  const actionsColumn: ColumnDef<Dentist> = {
    id: 'actions',
    header: '',
    meta: { align: 'end' },
    cell: (info) => {
      const dentist = info.row.original;
      if (!canUpdateDentist && !canDeleteDentist) {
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
            {canUpdateDentist ? (
              <MenuItem
                className="cursor-pointer"
                onClick={(event) => handleEditClick(dentist, event)}
              >
                <PencilSimpleIcon className="size-4" />
                {t('common.edit')}
              </MenuItem>
            ) : null}
            {canDeleteDentist ? (
              <MenuItem
                className="cursor-pointer"
                variant="destructive"
                onClick={(event) => handleDeleteClick(dentist, event)}
              >
                <TrashIcon className="size-4" />
                {t('common.delete')}
              </MenuItem>
            ) : null}
          </MenuPopup>
        </Menu>
      );
    }
  };

  const columns: ColumnDef<Dentist>[] = baseColumns;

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

  const customFilterFn = useCallback((item: Dentist, filterValue: string) => {
    if (filterValue === 'with_commission') {
      return item.hasCommission === true;
    }
    if (filterValue === 'without_commission') {
      return item.hasCommission === false;
    }
    return true;
  }, []);

  const labels = {
    allTabLabel: t('dentists.tabs.all'),
    entriesKey: 'dentists.labels.entries',
    documentsKey: 'dentists.labels.documents',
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

  const handleRowClick = useCallback(
    (dentist: Dentist) => {
      if (!canUpdateDentist) {
        return;
      }
      openEditDialog(dentist);
    },
    [openEditDialog, canUpdateDentist]
  );

  const { onTabFilterChange } = params;
  const handleTabFilterChange = useCallback(
    (value: DentistTabFilter) => {
      onTabFilterChange?.(value);
    },
    [onTabFilterChange]
  );

  return {
    columns,
    data,
    tabs,
    labels,
    filtersConfig,
    editDentistDialog,
    deleteDentistDialog,
    editStaffDialog,
    isFetching: params.isFetching ?? false,
    tabFilter: params.tabFilter ?? 'all',
    handleTabFilterChange,
    handleRowClick,
    onSearchChange: params.onSearchChange,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting,
    customFilterFn,
    serverPagination: params.serverPagination
  };
}
