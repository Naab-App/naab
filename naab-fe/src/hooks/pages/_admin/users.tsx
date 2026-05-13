import { useMemo } from 'react';
import type {
  DataTableAction,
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
  LockKeyIcon,
  LockKeyOpenIcon,
  ProhibitIcon,
  UserPlusIcon,
  UserSwitchIcon,
  UsersIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/utils/common/date-format';

type AdminUserAgeGroup = 'new' | 'old';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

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
  ageGroup: AdminUserAgeGroup;
  archivedAt: string | null;
  archiveReason: string | null;
  joinedClinicsCount: number;
  currentClinicId: string | null;
  defaultClinicId: string | null;
  subscription: AdminUserListItem['subscription'];
  trialDaysRemaining: number | null;
}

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
  onToggleAdminStatus: (user: AdminUser) => void;
  onToggleSubscriptionEnded: (user: AdminUser, ended: boolean) => void;
  onOpenCreateUser: () => void;
  impersonatingUserId?: string | null;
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

function isActiveFreeTrial(
  subscription: AdminUser['subscription'],
  referenceTimestamp: number
): boolean {
  if (subscription?.status !== 'trialing' || subscription.isTrialExpired) {
    return false;
  }

  if (!subscription.trialEnd) {
    return false;
  }

  const trialEndTimestamp = new Date(subscription.trialEnd).getTime();

  return (
    Number.isFinite(trialEndTimestamp) && trialEndTimestamp > referenceTimestamp
  );
}

function resolveTrialDaysRemaining(
  subscription: AdminUser['subscription'],
  referenceTimestamp: number
): number | null {
  if (subscription?.status !== 'trialing' || subscription.isTrialExpired) {
    return null;
  }

  if (!subscription.trialEnd) {
    return null;
  }

  const trialEndTimestamp = new Date(subscription.trialEnd).getTime();
  if (!Number.isFinite(trialEndTimestamp)) {
    return null;
  }

  const remainingMs = trialEndTimestamp - referenceTimestamp;
  if (remainingMs <= 0) {
    return null;
  }

  return Math.ceil(remainingMs / DAY_MS);
}

function getSubscriptionTargetClinicId(user: AdminUser): string | null {
  return user.subscription?.clinicId ?? user.currentClinicId;
}

function isSubscriptionAccessEnded(user: AdminUser): boolean {
  return (
    getSubscriptionTargetClinicId(user) !== null &&
    !user.subscription?.hasAccess
  );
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
        ageGroup: resolveAdminUserAgeGroup(
          user.joinedAt,
          props.referenceTimestamp
        ),
        archivedAt: user.archivedAt,
        archiveReason: user.archiveReason,
        joinedClinicsCount: user.joinedClinicsCount,
        currentClinicId:
          user.currentClinic?.id ?? user.subscription?.clinicId ?? null,
        defaultClinicId:
          user.clinics[0]?.id ??
          user.currentClinic?.id ??
          user.subscription?.clinicId ??
          null,
        subscription: user.subscription,
        trialDaysRemaining: resolveTrialDaysRemaining(
          user.subscription,
          props.referenceTimestamp
        )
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
        accessorKey: 'joinedClinicsCount',
        header: t('adminUsers.columns.clinics'),
        meta: { align: 'center' },
        cell: (info) => {
          const user = info.row.original;

          return (
            <span className="text-sm font-medium text-text-primary">
              {user.joinedClinicsCount}
            </span>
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

          return (
            <span className="text-sm font-medium text-text-primary">
              {t(`adminUsers.plans.${plan}`)}
            </span>
          );
        }
      },
      {
        accessorKey: 'trialDaysRemaining',
        header: t('adminUsers.columns.trialDaysRemaining'),
        meta: { align: 'center' },
        cell: (info) => {
          const trialDaysRemaining = info.getValue<number | null>();

          return (
            <span className="text-sm text-text-secondary">
              {trialDaysRemaining ?? '-'}
            </span>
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
          align: 'center'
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
  const onToggleAdminStatus = props.onToggleAdminStatus;
  const onToggleSubscriptionEnded = props.onToggleSubscriptionEnded;
  const primaryAction = useMemo<DataTableAction>(
    () => ({
      label: t('adminUsers.action.createUser'),
      icon: UserPlusIcon,
      onClick: () => props.onOpenCreateUser()
    }),
    [props.onOpenCreateUser, t]
  );
  const rowActions: DataTableRowActionsConfig<AdminUser> = useMemo(
    () => ({
      mode: 'menu',
      enableRowContextMenu: true,
      menuWidthClassName: 'w-52',
      getActions: (user) => {
        const subscriptionEnded = isSubscriptionAccessEnded(user);
        const activeFreeTrial = isActiveFreeTrial(
          user.subscription,
          props.referenceTimestamp
        );
        const adminStatusAction = {
          key: user.isSuperAdmin ? 'remove-admin' : 'make-admin',
          label: t(
            user.isSuperAdmin
              ? 'adminUsers.rowActions.removeAdmin'
              : 'adminUsers.rowActions.makeAdmin'
          ),
          icon: user.isSuperAdmin ? LockKeyIcon : LockKeyOpenIcon,
          destructive: user.isSuperAdmin,
          onClick: () => onToggleAdminStatus(user)
        };

        if (user.isSuperAdmin) {
          return [adminStatusAction];
        }

        return [
          adminStatusAction,
          {
            key: 'impersonate-user',
            label: t('adminUsers.rowActions.impersonate'),
            icon: UserSwitchIcon,
            disabled:
              props.impersonatingUserId != null ||
              user.defaultClinicId === null,
            disabledReason:
              user.defaultClinicId === null
                ? t('adminUsers.impersonateDialog.noClinics')
                : undefined,
            onClick: () => onOpenImpersonate(user)
          },
          {
            key: 'manage-plans',
            label: t('adminUsers.rowActions.managePlans'),
            icon: CreditCardIcon,
            onClick: () => onOpenManagePlan(user)
          },
          {
            key: subscriptionEnded
              ? 'restore-subscription'
              : 'end-subscription',
            label: t(
              subscriptionEnded
                ? 'adminUsers.rowActions.restoreSubscription'
                : 'adminUsers.rowActions.endSubscription'
            ),
            icon: subscriptionEnded ? LockKeyOpenIcon : LockKeyIcon,
            destructive: !subscriptionEnded,
            separatorBefore: true,
            hidden: getSubscriptionTargetClinicId(user) === null,
            onClick: () => onToggleSubscriptionEnded(user, !subscriptionEnded)
          },
          {
            key: 'extend-trial',
            label: t('adminUsers.rowActions.extendTrial'),
            icon: CalendarPlusIcon,
            hidden: !activeFreeTrial,
            onClick: () => onOpenExtendTrial(user)
          },
          {
            key: 'end-trial',
            label: t('adminUsers.rowActions.endTrial'),
            icon: ProhibitIcon,
            destructive: true,
            hidden: !activeFreeTrial,
            onClick: () => onEndTrial(user)
          }
        ];
      }
    }),
    [
      onEndTrial,
      onOpenExtendTrial,
      onOpenImpersonate,
      onOpenManagePlan,
      onToggleAdminStatus,
      onToggleSubscriptionEnded,
      props.impersonatingUserId,
      props.referenceTimestamp,
      t
    ]
  );

  return {
    columns,
    data,
    tabs,
    labels,
    rowActions,
    action: primaryAction,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter: props.tabFilter,
    handleTabFilterChange: props.onTabFilterChange
  };
}
