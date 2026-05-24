import type {
  DataTableRowAction,
  DataTableRowActionsConfig
} from '@/@types/common/data-table';
import type { AdminUser } from '@/@types/pages/_admin/admin-user';
import {
  CreditCardIcon,
  LockKeyIcon,
  LockKeyOpenIcon,
  UserSwitchIcon
} from '@phosphor-icons/react';
import type { TFunction } from 'i18next';

interface BuildAdminUserRowActionsConfigOptions {
  t: TFunction;
  impersonatingUserId?: string | null;
  onToggleAdminStatus: (user: AdminUser) => void;
  onOpenImpersonate: (user: AdminUser) => void;
  onOpenManagePlan: (user: AdminUser) => void;
}

function buildAdminStatusRowAction(
  user: AdminUser,
  options: Pick<BuildAdminUserRowActionsConfigOptions, 't' | 'onToggleAdminStatus'>
): DataTableRowAction<AdminUser> {
  return {
    key: user.isSuperAdmin ? 'remove-admin' : 'make-admin',
    label: options.t(
      user.isSuperAdmin
        ? 'adminUsers.rowActions.removeAdmin'
        : 'adminUsers.rowActions.makeAdmin'
    ),
    icon: user.isSuperAdmin ? LockKeyIcon : LockKeyOpenIcon,
    destructive: user.isSuperAdmin,
    onClick: () => options.onToggleAdminStatus(user)
  };
}

export function buildAdminUserRowActionsConfig(
  options: BuildAdminUserRowActionsConfigOptions
): DataTableRowActionsConfig<AdminUser> {
  return {
    mode: 'menu',
    enableRowContextMenu: true,
    menuWidthClassName: 'w-48',
    getActions: (user) => {
      const adminStatusAction = buildAdminStatusRowAction(user, options);

      if (user.isSuperAdmin) {
        return [adminStatusAction];
      }

      return [
        adminStatusAction,
        {
          key: 'impersonate-user',
          label: options.t('adminUsers.rowActions.impersonate'),
          icon: UserSwitchIcon,
          disabled:
            options.impersonatingUserId != null ||
            user.defaultClinicId === null,
          disabledReason:
            user.defaultClinicId === null
              ? options.t('adminUsers.impersonateDialog.noClinics')
              : undefined,
          onClick: () => options.onOpenImpersonate(user)
        },
        {
          key: 'manage-subscription',
          label: options.t('adminUsers.rowActions.manageSubscription'),
          icon: CreditCardIcon,
          onClick: () => options.onOpenManagePlan(user)
        }
      ];
    }
  };
}
