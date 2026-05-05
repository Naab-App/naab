import { useMemo } from 'react';
import type {
  DataTableRowActionsConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type {
  AdminUserListItem,
  AdminUserListResponse
} from '@/lib/convex/data/admin-users';
import type { AdminUsersTabFilter } from '@/schemas/routes/_admin/users';
import {
  CalendarPlusIcon,
  CreditCardIcon,
  ProhibitIcon,
  SignOutIcon,
  UserSwitchIcon,
  UsersIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { formatDate } from '@/utils/common/date-format';

type AdminUserStatus = 'active' | 'archived';
type AdminUserAgeGroup = 'new' | 'old';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export interface AdminUser {
  id: string;
  name: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  image: string | null;
  joinedAt: string;
  lastSeenAt: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  isSuperAdmin: boolean;
  status: AdminUserStatus;
  ageGroup: AdminUserAgeGroup;
  archivedAt: string | null;
  archiveReason: string | null;
  joinedClinicsCount: number;
  ownedClinicsCount: number;
  currentClinicName: string | null;
  subscription: AdminUserListItem['subscription'];
}

type AdminUserSubscriptionStatus =
  | NonNullable<AdminUser['subscription']>['status']
  | 'none';

interface AdminUsersPropsHook {
  adminUsersData: AdminUserListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: AdminUsersTabFilter;
  onTabFilterChange: (value: AdminUsersTabFilter) => void;
  onOpenManagePlan: (user: AdminUser) => void;
  onOpenExtendTrial: (user: AdminUser) => void;
  onOpenImpersonate: (user: AdminUser) => void;
  onEndTrial: (user: AdminUser) => void;
  onLogOutUser: (user: AdminUser) => void;
  referenceTimestamp: number;
}

export type AdminUsersHook = ReturnType<typeof useAdminUsers>;

function formatNullableDate(language: string, value: string | null): string {
  return value ? formatDate(language, value) : '-';
}

function resolveAdminUserAgeGroup(
  joinedAt: string,
  referenceTimestamp: number
): AdminUserAgeGroup {
  return new Date(joinedAt).getTime() < referenceTimestamp - THIRTY_DAYS_MS
    ? 'old'
    : 'new';
}

function isActiveFreeTrial(subscription: AdminUser['subscription']): boolean {
  if (subscription?.status !== 'trialing' || subscription.isTrialExpired) {
    return false;
  }

  if (!subscription.trialEnd) {
    return false;
  }

  const trialEndTimestamp = new Date(subscription.trialEnd).getTime();

  return Number.isFinite(trialEndTimestamp) && trialEndTimestamp > Date.now();
}

function resolveUserStatusVariant(
  status: AdminUserStatus
): BadgeProps['variant'] {
  return status === 'active' ? 'success' : 'destructive';
}

function resolveSubscriptionStatusVariant(
  status: AdminUserSubscriptionStatus
): BadgeProps['variant'] {
  if (status === 'active') {
    return 'success';
  }
  if (status === 'trialing') {
    return 'warning';
  }
  if (status === 'past_due') {
    return 'destructive';
  }

  return 'outline';
}

export function useAdminUsers(props: AdminUsersPropsHook) {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const adminUsersDataItems = props.adminUsersData.data;

  const data: AdminUser[] = useMemo(
    () =>
      adminUsersDataItems.map((user) => ({
        id: user.id,
        name: user.name,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        image: user.image,
        joinedAt: user.joinedAt,
        lastSeenAt: user.lastSeenAt,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        isSuperAdmin: user.isSuperAdmin,
        status: user.isArchived ? 'archived' : 'active',
        ageGroup: resolveAdminUserAgeGroup(
          user.joinedAt,
          props.referenceTimestamp
        ),
        archivedAt: user.archivedAt,
        archiveReason: user.archiveReason,
        joinedClinicsCount: user.joinedClinicsCount,
        ownedClinicsCount: user.ownedClinicsCount,
        currentClinicName: user.currentClinic?.name ?? null,
        subscription: user.subscription
      })),
    [adminUsersDataItems, props.referenceTimestamp]
  );

  const columns: ColumnDef<AdminUser>[] = useMemo(() => {
    return [
      {
        accessorKey: 'name',
        header: t('adminUsers.columns.name'),
        cell: (info) => {
          const user = info.row.original;

          return (
            <div className="flex items-center gap-3">
              <UserAvatar name={user.name} imageUrl={user.image} size="md" />
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <TruncateText className="w-fit font-medium text-text-primary">
                    {user.name}
                  </TruncateText>
                  {user.isSuperAdmin && (
                    <Badge size="sm" variant="purple">
                      {t('adminUsers.roles.superAdmin')}
                    </Badge>
                  )}
                </div>
                <TruncateText className="text-sm text-text-secondary">
                  {user.email ?? '-'}
                </TruncateText>
              </div>
            </div>
          );
        }
      },
      {
        accessorKey: 'currentClinicName',
        header: t('adminUsers.columns.clinics'),
        cell: (info) => {
          const user = info.row.original;

          return (
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-sm font-medium text-text-primary">
                {user.joinedClinicsCount}
              </span>
              {user.currentClinicName && (
                <TruncateText className="max-w-36 text-xs text-text-secondary">
                  {user.currentClinicName}
                </TruncateText>
              )}
              {user.ownedClinicsCount > 0 && (
                <span className="text-xs text-text-tertiary">
                  {t('adminUsers.ownedClinicCount', {
                    count: user.ownedClinicsCount
                  })}
                </span>
              )}
            </div>
          );
        }
      },
      {
        accessorKey: 'subscription',
        header: t('adminUsers.columns.plan'),
        meta: { align: 'center' },
        cell: (info) => {
          const subscription = info.row.original.subscription;
          const plan = subscription?.plan ?? 'none';
          const status = (subscription?.status ??
            'none') as AdminUserSubscriptionStatus;

          return (
            <div className="flex min-w-0 flex-col items-center gap-1">
              <Badge
                size="sm"
                variant={resolveSubscriptionStatusVariant(status)}
              >
                {t(`adminUsers.plans.${plan}`)}
              </Badge>
              <span className="text-xs text-text-tertiary">
                {t(`adminUsers.subscriptionStatus.${status}`)}
              </span>
            </div>
          );
        }
      },
      {
        accessorKey: 'status',
        header: t('adminUsers.columns.status'),
        meta: { align: 'center' },
        cell: (info) => {
          const status = info.getValue<AdminUserStatus>();

          return (
            <Badge size="sm" variant={resolveUserStatusVariant(status)}>
              {t(`adminUsers.status.${status}`)}
            </Badge>
          );
        }
      },
      {
        accessorKey: 'joinedAt',
        header: t('adminUsers.columns.joinedAt'),
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-sm text-text-secondary">
            {formatDate(language, info.getValue<string>())}
          </span>
        )
      },
      {
        accessorKey: 'lastSeenAt',
        header: t('adminUsers.columns.lastSeenAt'),
        meta: { align: 'center' },
        cell: (info) => (
          <span className="text-sm text-text-secondary">
            {formatNullableDate(language, info.getValue<string | null>())}
          </span>
        )
      },
      {
        accessorKey: 'archivedAt',
        header: t('adminUsers.columns.archivedAt'),
        meta: {
          align: 'center',
          columnSettingsDefaultVisible: false
        },
        cell: (info) => (
          <span className="text-sm text-text-secondary">
            {formatNullableDate(language, info.getValue<string | null>())}
          </span>
        )
      },
      {
        id: 'actions',
        header: '',
        meta: { align: 'end' }
      } as ColumnDef<AdminUser>
    ];
  }, [language, t]);

  const tabs = useMemo<DataTableTabsConfig<AdminUser>>(
    () => ({
      field: 'ageGroup',
      tabs: [
        {
          label: t('adminUsers.tabs.old'),
          value: 'old'
        },
        {
          label: t('adminUsers.tabs.new'),
          value: 'new'
        }
      ]
    }),
    [t]
  );

  const labels = useMemo(
    () => ({
      allTabLabel: t('adminUsers.tabs.all'),
      entriesKey: 'adminUsers.labels.entries',
      documentsKey: 'adminUsers.labels.documents',
      entriesIcon: UsersIcon,
      emptyTitle: t('adminUsers.labels.emptyMessage'),
      emptyDescription: t('adminUsers.labels.emptyDescription'),
      emptyIcon: UsersIcon,
      searchPlaceholder: t('common.dataTable.searchPlaceholders.adminUsers')
    }),
    [t]
  );

  const onOpenManagePlan = props.onOpenManagePlan;
  const onOpenExtendTrial = props.onOpenExtendTrial;
  const onOpenImpersonate = props.onOpenImpersonate;
  const onEndTrial = props.onEndTrial;
  const onLogOutUser = props.onLogOutUser;
  const rowActions: DataTableRowActionsConfig<AdminUser> = useMemo(
    () => ({
      mode: 'menu',
      enableRowContextMenu: true,
      menuWidthClassName: 'w-52',
      getActions: (user) => [
        {
          key: 'impersonate-user',
          label: t('adminUsers.rowActions.impersonate'),
          icon: UserSwitchIcon,
          onClick: () => onOpenImpersonate(user)
        },
        {
          key: 'manage-plans',
          label: t('adminUsers.rowActions.managePlans'),
          icon: CreditCardIcon,
          onClick: () => onOpenManagePlan(user)
        },
        {
          key: 'extend-trial',
          label: t('adminUsers.rowActions.extendTrial'),
          icon: CalendarPlusIcon,
          onClick: () => onOpenExtendTrial(user)
        },
        {
          key: 'end-trial',
          label: t('adminUsers.rowActions.endTrial'),
          icon: ProhibitIcon,
          destructive: true,
          hidden: !isActiveFreeTrial(user.subscription),
          onClick: () => onEndTrial(user)
        },
        {
          key: 'log-out-user',
          label: t('adminUsers.rowActions.logOutUser'),
          icon: SignOutIcon,
          destructive: true,
          separatorBefore: true,
          disabled: (row) => row.status === 'archived',
          disabledReason: t('adminUsers.logOutUser.alreadyLoggedOut'),
          onClick: () => onLogOutUser(user)
        }
      ]
    }),
    [
      onEndTrial,
      onOpenExtendTrial,
      onOpenImpersonate,
      onOpenManagePlan,
      onLogOutUser,
      t
    ]
  );

  return {
    columns,
    data,
    tabs,
    labels,
    rowActions,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange
  };
}
