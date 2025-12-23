import { useState } from 'react';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { DentistListResponse } from '@/api/dentists';
import type { AddDentistDialogFormSchema } from '@/schemas/pages/_app/dentists/add-dentist-dialog';
import { UserIcon } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';

import { useAddDentistDialog } from './dentists/add-dentist-dialog';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils/common';

export type DentistEmploymentType = 'full-time' | 'part-time';

const AVATAR_COLORS = [
  'bg-blue-300',
  'bg-blue-400',
  'bg-blue-500',
  'bg-blue-600',
  'bg-blue-700',
  'bg-sky-300',
  'bg-sky-400',
  'bg-sky-500',
  'bg-sky-600',
  'bg-cyan-500'
];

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
  name: string;
  phone: string;
  email: string;
  specialization: string;
  workingDays: WorkingDayKey[];
  employmentType: DentistEmploymentType;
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

function getInitials(name: string): string {
  const parts = name.split(' ');
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`;
  }
  return name.substring(0, 2);
}

function getAvatarColor(name: string): string {
  const hash = hashString(name);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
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

function getEmploymentType(seed: string): DentistEmploymentType {
  return hashString(seed) % 3 === 0 ? 'part-time' : 'full-time';
}

function createLocalDentistId() {
  return `dentist-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

export function useDentists(params: UseDentistsParams) {
  const { t } = useTranslation();
  const [customDentists, setCustomDentists] = useState<Dentist[]>([]);

  const handleCreateDentist = (values: AddDentistDialogFormSchema) => {
    const name = values.name.trim();
    if (!name) return;

    const seed = `${name}-${values.phone ?? ''}`;
    const dentist: Dentist = {
      id: createLocalDentistId(),
      name,
      phone: values.phone?.trim() ?? '',
      email: '',
      specialization: t('dentists.defaults.specialization'),
      workingDays: getWorkingDays(seed),
      employmentType: getEmploymentType(seed)
    };

    setCustomDentists((prev) => [dentist, ...prev]);
  };

  const addDentistDialog = useAddDentistDialog({
    onCreate: handleCreateDentist
  });

  const employmentTypeMeta = {
    'full-time': {
      label: t('dentists.employment.fullTime'),
      variant: 'success' as const
    },
    'part-time': {
      label: t('dentists.employment.partTime'),
      variant: 'warning' as const
    }
  };

  const weekDays = WORKING_DAY_KEYS.map((dayKey) => ({
    key: dayKey,
    label: t(`bigCalendar.weekDays.${dayKey}` as never)
  }));

  const data: Dentist[] = [
    ...customDentists,
    ...(params.dentistsData.data?.map((dentist) => {
      const name = dentist.user?.name?.trim() || t('dentists.defaults.name');
      const seed = dentist.id || name;

      return {
        id: dentist.id,
        name,
        phone: dentist.phone ?? '',
        email: dentist.user?.email ?? '',
        specialization:
          dentist.specialization ?? t('dentists.defaults.specialization'),
        workingDays: getWorkingDays(seed),
        employmentType: getEmploymentType(seed),
        avatar: dentist.user?.image ?? undefined
      };
    }) ?? [])
  ];

  const columns: ColumnDef<Dentist>[] = [
    {
      accessorKey: 'name',
      header: t('dentists.columns.name'),
      meta: { align: 'left' },
      cell: (info) => {
        const dentist = info.row.original;
        const initials = getInitials(dentist.name);
        const avatarColor = getAvatarColor(dentist.name);
        return (
          <div className="flex items-center gap-3">
            {dentist.avatar ? (
              <img
                src={dentist.avatar}
                alt={dentist.name}
                className="size-10 rounded-full object-cover"
              />
            ) : (
              <div
                className={cn(
                  'size-10 rounded-full flex items-center justify-center text-white text-sm font-medium',
                  avatarColor
                )}
              >
                {initials}
              </div>
            )}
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
        return (
          <div className="flex flex-col items-center gap-1 text-center">
            <span
              dir="ltr"
              className={cn(
                'text-text-primary font-medium',
                !phoneValue && 'text-text-tertiary font-normal'
              )}
            >
              {phoneValue || '--'}
            </span>
            <span
              dir="ltr"
              className={cn(
                'text-xs text-text-state-primary',
                !emailValue && 'text-text-tertiary'
              )}
            >
              {emailValue || '--'}
            </span>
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
    },
    {
      accessorKey: 'employmentType',
      header: t('dentists.columns.status'),
      meta: { align: 'center' },
      cell: (info) => {
        const dentist = info.row.original;
        const meta = employmentTypeMeta[dentist.employmentType];
        return (
          <Badge variant={meta.variant} className="uppercase tracking-wide">
            {meta.label}
          </Badge>
        );
      }
    }
  ];

  const tabs: DataTableTabsConfig<Dentist> = {
    field: 'employmentType',
    tabs: [
      { label: t('dentists.tabs.fullTime'), value: 'full-time' },
      { label: t('dentists.tabs.partTime'), value: 'part-time' }
    ]
  };

  const action: DataTableAction = {
    label: t('dentists.action.addDentist'),
    onClick: addDentistDialog.openDialog
  };

  const labels = {
    allTabLabel: t('dentists.tabs.all'),
    entriesLabel: t('dentists.labels.entries'),
    entriesIcon: UserIcon,
    previousLabel: t('dentists.labels.previous'),
    nextLabel: t('dentists.labels.next'),
    documentsLabel: t('dentists.labels.documents'),
    documentsSingularLabel: t('dentists.labels.documentsSingular'),
    emptyTitle: t('dentists.labels.emptyMessage'),
    emptyDescription: t('dentists.labels.emptyDescription'),
    emptyIcon: UserIcon
  };

  return {
    columns,
    data,
    tabs,
    action,
    labels,
    addDentistDialog
  };
}
