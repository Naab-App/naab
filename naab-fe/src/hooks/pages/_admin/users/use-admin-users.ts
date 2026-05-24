import { useMemo } from 'react';
import type {
  DataTableAction,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { AdminUser } from '@/@types/pages/_admin/admin-user';
import type { AdminUserListResponse } from '@/lib/convex/data/admin-users';
import type { AdminUsersTabFilter } from '@/schemas/routes/_admin/users';
import { UserPlusIcon, UsersIcon } from '@phosphor-icons/react';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { buildAdminUserRowActionsConfig } from '@/hooks/pages/_admin/users/admin-user-row-actions';
import { mapAdminUserListItem } from '@/utils/pages/_admin/map-admin-user';

interface AdminUsersPropsHook {
  adminUsersData: AdminUserListResponse;
  isLoading?: boolean;
  isFetching?: boolean;
  tabFilter: AdminUsersTabFilter;
  onTabFilterChange: (value: AdminUsersTabFilter) => void;
  onOpenManagePlan: (user: AdminUser) => void;
  onOpenImpersonate: (user: AdminUser) => void;
  onToggleAdminStatus: (user: AdminUser) => void;
  onOpenCreateUser: () => void;
  impersonatingUserId?: string | null;
  referenceTimestamp: number;
  columns: ColumnDef<AdminUser>[];
}

export function useAdminUsers(props: AdminUsersPropsHook) {
  const { t } = useTranslation();
  const adminUsersDataItems = props.adminUsersData.data;

  const data: AdminUser[] = useMemo(
    () =>
      adminUsersDataItems.map((user) =>
        mapAdminUserListItem(user, props.referenceTimestamp)
      ),
    [adminUsersDataItems, props.referenceTimestamp]
  );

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

  const primaryAction = useMemo<DataTableAction>(
    () => ({
      label: t('adminUsers.action.createUser'),
      icon: UserPlusIcon,
      onClick: () => props.onOpenCreateUser()
    }),
    [props.onOpenCreateUser, t]
  );

  const rowActions = useMemo(
    () =>
      buildAdminUserRowActionsConfig({
        t,
        impersonatingUserId: props.impersonatingUserId,
        onToggleAdminStatus: props.onToggleAdminStatus,
        onOpenImpersonate: props.onOpenImpersonate,
        onOpenManagePlan: props.onOpenManagePlan
      }),
    [
      props.impersonatingUserId,
      props.onOpenImpersonate,
      props.onOpenManagePlan,
      props.onToggleAdminStatus,
      t
    ]
  );

  return {
    columns: props.columns,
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
