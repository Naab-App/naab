import { useCallback, useEffect, useState } from 'react';

import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import { clinics } from '@/api/clinics';
import type { DentistListResponse } from '@/api/dentists';
import {
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  ClockIcon,
  UserIcon,
  XIcon
} from '@phosphor-icons/react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useAddDentistDialog } from './dentists/add-dentist-dialog';
import {
  type EditDentistData,
  useEditDentistDialog
} from './dentists/edit-dentist-dialog';
import { CopyableText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import { cn } from '@/utils/common';
import { handleApiError } from '@/utils/common/handle-api-error';

export type DentistStatus = 'active' | 'pending';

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
  odataId: string;
  odataUserId: string | null;
  name: string;
  phone: string;
  email: string;
  specialization: string;
  rawSpecialization: string | null;
  workingDays: WorkingDayKey[];
  status: DentistStatus;
  avatar?: string;
  invitationId: string | null;
  invitationEmail: string | null;
  invitationExpiresAt: Date | null;
  invitationCreatedAt: Date | null;
  organizationId: string;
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
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/dentists' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const locale = i18n.language as 'ar' | 'en';
  const dateLocale = locale === 'ar' ? ar : enUS;

  const addDentistDialog = useAddDentistDialog();
  const editDentistDialog = useEditDentistDialog();
  const cancelInvitation = clinics.useCancelClinicInvitation();
  const inviteMember = clinics.useInviteClinicMember();
  const dentistLimit = useSubscriptionLimit('dentists');

  const statusMeta = {
    active: {
      label: t('dentists.status.active'),
      variant: 'success' as const,
      icon: <CheckCircleIcon weight="bold" />
    },
    pending: {
      label: t('dentists.status.pending'),
      variant: 'warning' as const,
      icon: <ClockIcon weight="bold" />
    }
  };

  const weekDays = WORKING_DAY_KEYS.map((dayKey) => ({
    key: dayKey,
    label: String(t(`bigCalendar.weekDays.${dayKey}` as never))
  }));

  const data: Dentist[] = [
    ...(params.dentistsData.data?.map((dentist) => {
      const isActive = dentist.status === 'active';
      const name = isActive
        ? dentist.user?.name?.trim() || t('dentists.defaults.name')
        : dentist.invitationEmail || t('dentists.defaults.name');
      const seed = dentist.id || name;

      return {
        id: dentist.id,
        odataId: dentist.id,
        odataUserId: dentist.userId ?? null,
        name,
        phone: dentist.phone ?? '',
        email: isActive
          ? (dentist.user?.email ?? '')
          : (dentist.invitationEmail ?? ''),
        specialization: isActive
          ? (dentist.specialization ?? t('dentists.defaults.specialization'))
          : t('dentists.status.pending'),
        rawSpecialization: dentist.specialization ?? null,
        workingDays: isActive ? getWorkingDays(seed) : [],
        status: dentist.status as DentistStatus,
        avatar: dentist.user?.image ?? undefined,
        invitationId: dentist.invitationId ?? null,
        invitationEmail: dentist.invitationEmail ?? null,
        invitationExpiresAt: dentist.invitationExpiresAt
          ? new Date(dentist.invitationExpiresAt)
          : null,
        invitationCreatedAt: dentist.invitationCreatedAt
          ? new Date(dentist.invitationCreatedAt)
          : null,
        organizationId: dentist.organizationId
      };
    }) ?? [])
  ];

  const handleCancelInvitation = useCallback(
    async (invitationId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setCancellingId(invitationId);
      try {
        await cancelInvitation.mutateAsync({ invitationId });
        toast.success(t('toasts.invitationCancelled'));
      } catch (error) {
        handleApiError(error, {
          endpoint: '/api/auth/organization/cancel-invitation'
        });
      } finally {
        setCancellingId(null);
      }
    },
    [cancelInvitation, t]
  );

  const handleResendInvitation = useCallback(
    async (dentist: Dentist, e: React.MouseEvent) => {
      e.stopPropagation();
      if (!dentist.invitationEmail) return;
      setResendingId(dentist.invitationEmail);
      try {
        await inviteMember.mutateAsync({
          email: dentist.invitationEmail,
          role: 'dentist',
          organizationId: dentist.organizationId,
          teamId: dentist.organizationId,
          resend: true
        });
        toast.success(t('toasts.invitationSent'));
      } catch (error) {
        handleApiError(error, {
          endpoint: '/api/auth/organization/invite-member'
        });
      } finally {
        setResendingId(null);
      }
    },
    [inviteMember, t]
  );

  const columns: ColumnDef<Dentist>[] = [
    {
      accessorKey: 'name',
      header: t('dentists.columns.name'),
      meta: { align: 'left' },
      cell: (info) => {
        const dentist = info.row.original;
        const isPending = dentist.status === 'pending';
        return (
          <div className="flex items-center gap-3">
            <UserAvatar
              name={dentist.name}
              imageUrl={dentist.avatar}
              size="md"
            />
            <div className="flex flex-col">
              <span
                dir={isPending ? 'ltr' : undefined}
                className={cn(
                  'font-medium',
                  isPending ? 'text-text-secondary' : 'text-text-primary'
                )}
              >
                {dentist.name}
              </span>
              {isPending && dentist.invitationCreatedAt && (
                <span className="text-xs text-text-tertiary">
                  {formatDistanceToNow(dentist.invitationCreatedAt, {
                    addSuffix: true,
                    locale: dateLocale
                  })}
                </span>
              )}
            </div>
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
        if (dentist.status === 'pending') {
          return <span className="text-text-tertiary">-</span>;
        }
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
      cell: (info) => {
        const dentist = info.row.original;
        if (dentist.status === 'pending') {
          return <span className="text-text-tertiary">-</span>;
        }
        return (
          <span className="text-text-primary">{info.getValue<string>()}</span>
        );
      }
    },
    {
      accessorKey: 'status',
      header: t('dentists.columns.status'),
      meta: { align: 'center' },
      cell: (info) => {
        const dentist = info.row.original;
        const meta = statusMeta[dentist.status];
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
    field: 'status',
    tabs: [
      { label: t('dentists.tabs.active'), value: 'active' },
      { label: t('dentists.tabs.pending'), value: 'pending' }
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

  const handleTabFilterChange = (value: string) => {
    navigate({ to: '/dentists', search: (prev) => ({ ...prev, tab: value }) });
  };

  const handleRowClick = useCallback(
    (dentist: Dentist) => {
      if (dentist.status === 'pending') {
        return;
      }
      if (!editDentistDialog.isOwner) {
        return;
      }
      if (!dentist.odataUserId) {
        return;
      }
      const editData: EditDentistData = {
        dentistId: dentist.odataId,
        userId: dentist.odataUserId,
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
    cancellingId,
    resendingId
  };
}
