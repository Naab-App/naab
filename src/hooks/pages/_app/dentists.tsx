import { useCallback, useEffect, useMemo } from 'react';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { DataTableFiltersConfig } from '@/@types/common/data-table-filters';
import type { DentistListResponse } from '@/api/dentists';
import { UserIcon } from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import { useAddDentistDialog } from './dentists/add-dentist-dialog';
import {
  type EditDentistData,
  useEditDentistDialog
} from './dentists/edit-dentist-dialog';
import { CopyableText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { usePermissions } from '@/hooks/common';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { cn } from '@/utils/common';

export interface Dentist {
  id: string;
  odataId: string;
  odataUserId: string;
  name: string;
  phone: string;
  email: string;
  specialization: string;
  rawSpecialization: string | null;
  commissionRate: number;
  avatar?: string;
}

interface UseDentistsParams {
  dentistsData: DentistListResponse;
}

export type DentistsHook = ReturnType<typeof useDentists>;

const DEFAULT_TAB_FILTER = 'all';

export function useDentists(params: UseDentistsParams) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/dentists' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;

  const addDentistDialog = useAddDentistDialog();
  const editDentistDialog = useEditDentistDialog();
  const dentistLimit = useSubscriptionLimit('dentists');
  const { role, isOwner } = usePermissions();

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
        specialization:
          dentist.specialization ?? t('dentists.defaults.specialization'),
        rawSpecialization: dentist.specialization ?? null,
        commissionRate: (dentist as typeof dentist & { commissionRate?: number }).commissionRate ?? 100,
        avatar: dentist.user.image ?? undefined
      };
    }) ?? [];
  const uniqueSpecializations = useMemo(() => {
    return Array.from(new Set(data.map((d) => d.specialization))).filter(Boolean);
  }, [data]);
  const tabs: DataTableTabsConfig<Dentist> = useMemo(
    () => ({
      field: 'specialization',
      tabs: uniqueSpecializations.map((spec) => ({
        label: spec,
        value: spec
      })),
      tabMinWidth: 80,
      tabMaxWidth: 240
    }),
    [uniqueSpecializations]
  );
  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/dentists',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);
  const handleTabFilterChange = (value: string) => {
    navigate({ to: '/dentists', search: (prev) => ({ ...prev, tab: value }) });
  };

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
            <span className="font-medium text-text-primary">{dentist.name}</span>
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
        return (
          <div className="flex flex-col items-center gap-1 text-center">
            {phoneValue ? (
              <CopyableText
                value={phoneValue}
                textClassName={cn('text-text-primary font-medium')}
              />
            ) : (
              <span className="text-text-tertiary font-normal">-</span>
            )}
            {emailValue ? (
              <CopyableText
                value={emailValue}
                textClassName={cn('text-xs text-text-state-primary')}
              />
            ) : (
              <span className="text-xs text-text-tertiary">-</span>
            )}
          </div>
        );
      }
    },
    {
      accessorKey: 'commissionRate',
      header: t('dentists.columns.commissionRate'),
      meta: { align: 'center', hideOnMobile: true },
      cell: (info) => {
        const rate = info.getValue<number>();
        return (
          <span className="text-text-primary font-medium">{rate}%</span>
        );
      }
    },
    {
      accessorKey: 'specialization',
      header: t('dentists.columns.specialization'),
      meta: { align: 'center' },
      cell: (info) => (
        <span className="text-text-primary">{info.getValue<string>()}</span>
      )
    }
  ];

  const canAddDentist = role === 'admin' || role === 'owner' || isOwner;
  const action: DataTableAction | null = canAddDentist
    ? {
      label: t('dentists.action.addDentist'),
      onClick: addDentistDialog.openDialog,
      disabled: !dentistLimit.allowed,
      disabledReason: dentistLimit.message ?? undefined
    }
    : null;

  const labels = {
    allTabLabel: t('dentists.tabs.all'),
    entriesLabel: t('dentists.labels.entries'),
    entriesIcon: UserIcon,
    previousLabel: t('dentists.labels.previous'),
    nextLabel: t('dentists.labels.next'),
    emptyTitle: t('dentists.labels.emptyMessage'),
    emptyDescription: t('dentists.labels.emptyDescription'),
    emptyIcon: UserIcon
  };
  const filtersConfig: DataTableFiltersConfig = useMemo(
    () => ({
      searchFields: ['name', 'email', 'phone', 'specialization'],
      searchPlaceholder: t('common.dataTable.searchPlaceholder'),
      filters: [
        {
          type: 'dropdown',
          field: 'specialization',
          label: t('dentists.columns.specialization'),
          options: Array.from(new Set(data.map((d) => d.specialization)))
            .filter(Boolean)
            .map((spec) => ({
              label: spec,
              value: spec
            }))
        }
      ]
    }),
    [t, data]
  );
  const handleRowClick = useCallback(
    (dentist: Dentist) => {
      if (!editDentistDialog.isOwner) {
        return;
      }
      const editData: EditDentistData = {
        dentistId: dentist.odataId,
        userId: dentist.odataUserId,
        name: dentist.name,
        email: dentist.email,
        specialization: dentist.rawSpecialization,
        commissionRate: dentist.commissionRate
      };
      editDentistDialog.openDialog(editData);
    },
    [editDentistDialog]
  );

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    filtersConfig,
    tabFilter,
    handleTabFilterChange,
    addDentistDialog,
    editDentistDialog,
    handleRowClick
  };
}
