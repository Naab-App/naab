import { useCallback, useMemo } from 'react';

import type { DataTableAction } from '@/@types/common/data-table';
import type { DataTableFiltersConfig } from '@/@types/common/data-table-filters';
import type { DentistListResponse } from '@/api/dentists';
import { UserIcon } from '@phosphor-icons/react';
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

const WORKING_DAY_KEYS = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat'
] as const;

type WorkingDayKey = (typeof WORKING_DAY_KEYS)[number];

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
  workingDays: WorkingDayKey[];
  avatar?: string;
}

interface UseDentistsParams {
  dentistsData: DentistListResponse;
}

export type DentistsHook = ReturnType<typeof useDentists>;

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

function getWorkingDays(seed: string): WorkingDayKey[] {
  const hash = hashString(seed);
  const activeCount = 4 + (hash % 3);
  const startIndex = hash % WORKING_DAY_KEYS.length;
  return Array.from({ length: activeCount }, (_, index) => {
    const dayIndex = (startIndex + index) % WORKING_DAY_KEYS.length;
    return WORKING_DAY_KEYS[dayIndex];
  });
}

export function useDentists(params: UseDentistsParams) {
  const { t } = useTranslation();

  const addDentistDialog = useAddDentistDialog();
  const editDentistDialog = useEditDentistDialog();
  const dentistLimit = useSubscriptionLimit('dentists');
  const { role, isOwner } = usePermissions();

  const weekDays = WORKING_DAY_KEYS.map((dayKey) => ({
    key: dayKey,
    label: String(t(`bigCalendar.weekDays.${dayKey}` as never))
  }));

  const data: Dentist[] =
    params.dentistsData.data?.map((dentist) => {
      const name = dentist.user.name?.trim() || t('dentists.defaults.name');
      const seed = dentist.id || name;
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
        workingDays: getWorkingDays(seed),
        avatar: dentist.user.image ?? undefined
      };
    }) ?? [];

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
      accessorKey: 'workingDays',
      header: t('dentists.columns.workingDays'),
      meta: { align: 'center' },
      enableSorting: false,
      cell: (info) => {
        const dentist = info.row.original;
        return (
          <div className="flex items-center justify-center gap-1.5">
            {weekDays.map((day) => {
              const isWorkingDay = dentist.workingDays.includes(day.key);
              const label = day.label.slice(0, 1);
              return (
                <span
                  key={day.key}
                  title={day.label}
                  className={cn(
                    'size-6 rounded-full text-[10px] font-semibold flex items-center justify-center',
                    isWorkingDay
                      ? 'bg-primary/10 text-text-state-primary ring-1 ring-primary/20'
                      : 'bg-background-elevated text-text-tertiary'
                  )}
                >
                  {label}
                </span>
              );
            })}
          </div>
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
      searchPlaceholder: t('common.dataTable.searchPlaceholder')
    }),
    [t]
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
    action,
    labels,
    filtersConfig,
    addDentistDialog,
    editDentistDialog,
    handleRowClick
  };
}
