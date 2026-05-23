import { useMemo } from 'react';
import type { DataTableTabsConfig } from '@/@types/common/data-table';
import type { AdminUserListResponse } from '@/lib/convex/data/admin-users';
import type { AdminUsersTabFilter } from '@/schemas/routes/_admin/users';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import {
  buildAdminUsersLabels,
  buildAdminUsersPrimaryAction,
  buildAdminUsersRowActions
} from '@/hooks/pages/_admin/users/admin-users-columns';
import {
  type AdminUserRow,
  mapAdminUserListItem
} from '@/utils/pages/_admin/admin-user-row';

export type AdminUser = AdminUserRow;

export { buildAdminUsersColumns } from '@/hooks/pages/_admin/users/admin-users-columns';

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

  const data = useMemo(
    () =>
      props.adminUsersData.data.map((user) =>
        mapAdminUserListItem(user, props.referenceTimestamp)
      ),
    [props.adminUsersData.data, props.referenceTimestamp]
  );

  const tabs = useMemo<DataTableTabsConfig<AdminUser>>(
    () => ({
      field: 'ageGroup',
      tabs: [
        { label: t('adminUsers.tabs.old'), value: 'old' },
        { label: t('adminUsers.tabs.new'), value: 'new' }
      ]
    }),
    [t]
  );

  const action = useMemo(
    () => buildAdminUsersPrimaryAction(t, props.onOpenCreateUser),
    [props.onOpenCreateUser, t]
  );

  const rowActions = useMemo(
    () =>
      buildAdminUsersRowActions({
        t,
        impersonatingUserId: props.impersonatingUserId,
        onOpenImpersonate: props.onOpenImpersonate,
        onOpenManagePlan: props.onOpenManagePlan,
        onToggleAdminStatus: props.onToggleAdminStatus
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
    labels: buildAdminUsersLabels(t),
    rowActions,
    action,
    isLoading: props.isLoading ?? false,
    isFetching: props.isFetching ?? false,
    tabFilter: props.tabFilter,
    onTabFilterChange: props.onTabFilterChange
  };
}
