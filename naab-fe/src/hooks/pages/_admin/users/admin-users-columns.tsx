import type {
  DataTableAction,
  DataTableRowActionsConfig
} from '@/@types/common/data-table';
import {
  CreditCardIcon,
  LockKeyIcon,
  LockKeyOpenIcon,
  UserPlusIcon,
  UserSwitchIcon,
  UsersIcon
} from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import type { TFunction } from 'i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { AdminUserRow } from '@/utils/pages/_admin/admin-user-row';
import { formatDate } from '@/utils/common/date-format';

function formatNullableDate(language: string, value: string | null): string {
  return value ? formatDate(language, value) : '-';
}

export function buildAdminUsersColumns(
  t: TFunction,
  language: string
): ColumnDef<AdminUserRow>[] {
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
      meta: { align: 'center', filterable: false },
      cell: (info) => (
        <span className="text-sm font-medium text-text-primary">
          {info.row.original.joinedClinicsCount}
        </span>
      )
    },
    {
      accessorKey: 'subscription',
      header: t('adminUsers.columns.plan'),
      meta: { align: 'center', filterable: false },
      cell: (info) => {
        const plan = info.row.original.subscription?.plan ?? 'none';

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
      meta: { align: 'center', filterable: false },
      cell: (info) => (
        <span className="text-sm text-text-secondary">
          {info.getValue<number | null>() ?? '-'}
        </span>
      )
    },
    {
      accessorKey: 'joinedAt',
      header: t('adminUsers.columns.joinedAt'),
      meta: { align: 'center', filterType: 'date' },
      cell: (info) => (
        <span className="text-sm text-text-secondary">
          {formatDate(language, info.getValue<string>())}
        </span>
      )
    },
    {
      accessorKey: 'lastSeenAt',
      header: t('adminUsers.columns.lastSeenAt'),
      meta: { align: 'center', filterable: false },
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
        filterFieldId: 'isArchived',
        filterType: 'boolean'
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
      meta: { align: 'end', filterable: false }
    } as ColumnDef<AdminUserRow>
  ];
}

export function buildAdminUsersPrimaryAction(
  t: TFunction,
  onOpenCreateUser: () => void
): DataTableAction {
  return {
    label: t('adminUsers.action.createUser'),
    icon: UserPlusIcon,
    onClick: onOpenCreateUser
  };
}

export function buildAdminUsersRowActions(params: {
  t: TFunction;
  impersonatingUserId: string | null | undefined;
  onOpenImpersonate: (user: AdminUserRow) => void;
  onOpenManagePlan: (user: AdminUserRow) => void;
  onToggleAdminStatus: (user: AdminUserRow) => void;
}): DataTableRowActionsConfig<AdminUserRow> {
  return {
    mode: 'menu',
    enableRowContextMenu: true,
    menuWidthClassName: 'w-48',
    getActions: (user) => {
      const adminStatusAction = {
        key: user.isSuperAdmin ? 'remove-admin' : 'make-admin',
        label: params.t(
          user.isSuperAdmin
            ? 'adminUsers.rowActions.removeAdmin'
            : 'adminUsers.rowActions.makeAdmin'
        ),
        icon: user.isSuperAdmin ? LockKeyIcon : LockKeyOpenIcon,
        destructive: user.isSuperAdmin,
        onClick: () => params.onToggleAdminStatus(user)
      };

      if (user.isSuperAdmin) {
        return [adminStatusAction];
      }

      return [
        adminStatusAction,
        {
          key: 'impersonate-user',
          label: params.t('adminUsers.rowActions.impersonate'),
          icon: UserSwitchIcon,
          disabled:
            params.impersonatingUserId != null || user.defaultClinicId === null,
          disabledReason:
            user.defaultClinicId === null
              ? params.t('adminUsers.impersonateDialog.noClinics')
              : undefined,
          onClick: () => params.onOpenImpersonate(user)
        },
        {
          key: 'manage-subscription',
          label: params.t('adminUsers.rowActions.manageSubscription'),
          icon: CreditCardIcon,
          onClick: () => params.onOpenManagePlan(user)
        }
      ];
    }
  };
}

export function buildAdminUsersLabels(t: TFunction) {
  return {
    allTabLabel: t('adminUsers.tabs.all'),
    entriesKey: 'adminUsers.labels.entries',
    documentsKey: 'adminUsers.labels.documents',
    entriesIcon: UsersIcon,
    emptyTitle: t('adminUsers.labels.emptyMessage'),
    emptyDescription: t('adminUsers.labels.emptyDescription'),
    emptyIcon: UsersIcon,
    searchPlaceholder: t('common.dataTable.searchPlaceholders.adminUsers')
  };
}
