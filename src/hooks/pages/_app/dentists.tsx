import { useCallback, useMemo } from 'react';

import type { DataTableFiltersConfig } from '@/@types/common/data-table-filters';
import type { DentistListResponse } from '@/api/dentists';
import { UserIcon } from '@phosphor-icons/react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import {
  type EditDentistData,
  useEditDentistDialog
} from './dentists/edit-dentist-dialog';
import { CopyableText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { PERMISSIONS } from '@/constants/core/route-permissions';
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
  avatar?: string;
}

interface UseDentistsParams {
  dentistsData: DentistListResponse;
  onSearchChange?: (value: string) => void;
  onSortingChange?: (sorting: SortingState) => void;
  initialSorting?: SortingState;
}

export type DentistsHook = ReturnType<typeof useDentists>;

export function useDentists(params: UseDentistsParams) {
  const { t } = useTranslation();

  const editDentistDialog = useEditDentistDialog();
  const { hasPermission } = usePermissions();

  const canUpdateDentist = hasPermission(PERMISSIONS.DENTISTS_UPDATE);

  const data: Dentist[] =
    params.dentistsData.data?.map((dentist) => {
      const name = dentist.user.name?.trim() || t('dentists.defaults.name');
      return {
        id: dentist.id,
        odataId: dentist.id,
        odataUserId: dentist.userId,
        name,
        phone: dentist.phone ?? '',
        email: dentist.user.email ?? '',
        commissionRate: (dentist as typeof dentist & { commissionRate?: number }).commissionRate ?? 100,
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

  return {
    columns,
    data,
    labels,
    filtersConfig,
    editDentistDialog,
    handleRowClick,
    onSearchChange: params.onSearchChange,
    onSortingChange: params.onSortingChange,
    initialSorting: params.initialSorting
  };
}
