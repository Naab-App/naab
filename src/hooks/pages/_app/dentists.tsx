import { useCallback, useEffect, useMemo, useState } from 'react';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { clinics } from '@/api/clinics';
import type { DentistListResponse } from '@/api/dentists';
import { handleApiError } from '@/utils/common/handle-api-error';
import { Briefcase, Clock, UserIcon } from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useAddDentistDialog } from './dentists/add-dentist-dialog';
import {
  useEditDentistDialog,
  type EditDentistData
} from './dentists/edit-dentist-dialog';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useSubscriptionUsageStore } from '@/stores/subscription-usage';
import { cn } from '@/utils/common';

export type DentistEmploymentType = 'full-time' | 'part-time';

const DEFAULT_TAB_FILTER = 'all';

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
  userId: string;
  name: string;
  phone: string;
  email: string;
  specialization: string;
  rawSpecialization: string | null;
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

export function useDentists(params: UseDentistsParams) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/dentists' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const addDentistDialog = useAddDentistDialog();
  const editDentistDialog = useEditDentistDialog();
  const clinicInvitations = clinics.useListClinicInvitations();
  const cancelInvitation = clinics.useCancelClinicInvitation();
  const inviteMember = clinics.useInviteClinicMember();
  const usage = useSubscriptionUsageStore((state) => state.usage);
  const dentistLimit = useMemo(() => {
    if (!usage) {
      return { allowed: true, message: null };
    }
    const detail = usage.dentists;
    if (!detail || detail.unlimited) {
      return { allowed: true, message: null };
    }
    const allowed = detail.remaining > 0;
    return {
      allowed,
      message: allowed
        ? null
        : t('subscriptionLimits.dentists', {
            used: detail.used,
            limit: detail.limit
          })
    };
  }, [usage, t]);

  const employmentTypeMeta = {
    'full-time': {
      label: t('dentists.employment.fullTime'),
      variant: 'success' as const,
      icon: <Briefcase weight="bold" />
    },
    'part-time': {
      label: t('dentists.employment.partTime'),
      variant: 'warning' as const,
      icon: <Clock weight="bold" />
    }
  };

  const weekDays = WORKING_DAY_KEYS.map((dayKey) => ({
    key: dayKey,
    label: String(t(`bigCalendar.weekDays.${dayKey}` as never))
  }));

  const data: Dentist[] = [
    ...(params.dentistsData.data?.map((dentist) => {
      const name = dentist.user?.name?.trim() || t('dentists.defaults.name');
      const seed = dentist.id || name;

      return {
        id: dentist.id,
        userId: dentist.userId,
        name,
        phone: dentist.phone ?? '',
        email: dentist.user?.email ?? '',
        specialization:
          dentist.specialization ?? t('dentists.defaults.specialization'),
        rawSpecialization: dentist.specialization ?? null,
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
        return (
          <div className="flex flex-col items-center gap-1 text-center">
            <span
              dir="ltr"
              className={cn(
                'text-text-primary font-medium',
                !phoneValue && 'text-text-tertiary font-normal'
              )}
            >
              {phoneValue || '-'}
            </span>
            <span
              dir="ltr"
              className={cn(
                'text-xs text-text-state-primary',
                !emailValue && 'text-text-tertiary'
              )}
            >
              {emailValue || '-'}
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
          <Badge
            variant={meta.variant}
            icon={meta.icon}
            className="uppercase tracking-wide"
          >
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
    onClick: addDentistDialog.openDialog,
    disabled: !dentistLimit.allowed,
    disabledReason: dentistLimit.message ?? undefined
  };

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

  const handleTabFilterChange = (value: 'all' | 'full-time' | 'part-time') => {
    navigate({ to: '/dentists', search: (prev) => ({ ...prev, tab: value }) });
  };

  const handleCancelInvitation = useCallback(
    async (invitationId: string) => {
      setCancellingId(invitationId);
      try {
        await cancelInvitation.mutateAsync({ invitationId });
        toast.success(t('toasts.invitationCancelled'));
        await clinicInvitations.refetch();
      } catch (error) {
        handleApiError(error);
      } finally {
        setCancellingId(null);
      }
    },
    [cancelInvitation, t, clinicInvitations]
  );

  const handleResendInvitation = useCallback(
    async (invitation: { email: string; role: string; organizationId: string }) => {
      setResendingId(invitation.email);
      try {
        await inviteMember.mutateAsync({
          email: invitation.email,
          role: invitation.role,
          organizationId: invitation.organizationId,
          resend: true
        });
        toast.success(t('toasts.invitationSent'));
        await clinicInvitations.refetch();
      } catch (error) {
        handleApiError(error);
      } finally {
        setResendingId(null);
      }
    },
    [inviteMember, t, clinicInvitations]
  );

  const pendingInvitations =
    clinicInvitations.data?.filter(
      (inv: { status: string }) => inv.status === 'pending'
    ) ?? [];

  const handleRowClick = useCallback(
    (dentist: Dentist) => {
      if (!editDentistDialog.isOwner) {
        return;
      }
      const editData: EditDentistData = {
        dentistId: dentist.id,
        userId: dentist.userId,
        name: dentist.name,
        email: dentist.email,
        specialization: dentist.rawSpecialization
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
    addDentistDialog,
    editDentistDialog,
    tabFilter,
    handleTabFilterChange,
    handleRowClick,
    pendingInvitations,
    isLoadingInvitations: clinicInvitations.isLoading,
    handleCancelInvitation,
    handleResendInvitation,
    cancellingId,
    resendingId
  };
}
