import { useCallback, useMemo, useState } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type { AdminUser } from '@/@types/pages/_admin/admin-user';
import {
  type AdminUserListItem,
  type AdminUserListResponse,
  type AdminUserSortBy,
  type GetAdminUsersQueryParams,
  adminUserListPageQuery,
  adminUsers as adminUsersHooks
} from '@/lib/convex/data/admin-users';
import { handleError } from '@/lib/errors';
import type { AdminUsersTabFilter } from '@/schemas/routes/_admin/users';
import { useSearch } from '@tanstack/react-router';
import type { ColumnDef } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import {
  type AdminUser,
  buildAdminUsersColumns,
  useAdminUsers
} from '@/hooks/pages/_admin/users';
import { useAdminUserImpersonation } from '@/hooks/pages/_admin/users/admin-user-impersonation';
import { useCreateAdminUserDialog } from '@/hooks/pages/_admin/users/create-admin-user-dialog';
import { floorTimestampToIntervalMs } from '@naab/shared/time';

const DEFAULT_TAB_FILTER: AdminUsersTabFilter = 'all';

const COLUMN_SORT_MAPPING: ColumnSortMapping<AdminUserSortBy> = {
  name: 'name',
  joinedAt: { field: 'joinedAt', type: 'date' },
  lastSeenAt: { field: 'lastSeenAt', type: 'date' },
  archivedAt: { field: 'isArchived', type: 'boolean' }
};

function adminUsersTabToParams(
  tab: AdminUsersTabFilter
): Partial<GetAdminUsersQueryParams> {
  if (tab === 'old') {
    return { ageGroup: 'old', includeArchived: true };
  }
  if (tab === 'new') {
    return { ageGroup: 'new', includeArchived: true };
  }

  return { includeArchived: true };
}

export type AdminUsersPageResultHook = ReturnType<typeof useAdminUsersPage>;

export function useAdminUsersPage() {
  const { t, i18n } = useTranslation();
  const { tab, filters } = useSearch({ from: '/_admin/users' });
  const columns = useMemo(
    () => buildAdminUsersColumns(t, i18n.language),
    [i18n.language, t]
  );
  const [referenceTimestamp] = useState(() =>
    floorTimestampToIntervalMs(Date.now())
  );
  const extraParams = useMemo<Partial<GetAdminUsersQueryParams>>(
    () => ({ referenceTimestamp }),
    [referenceTimestamp]
  );

  const tablePage = useTablePageQuery<
    GetAdminUsersQueryParams,
    AdminUserListResponse['data'][number],
    AdminUsersTabFilter,
    AdminUserSortBy
  >({
    route: { to: '/users' },
    defaultTab: DEFAULT_TAB_FILTER,
    currentTab: tab,
    currentFilters: filters,
    columns: columns as ColumnDef<AdminUserListItem, unknown>[],
    feature: 'admin-users',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: adminUserListPageQuery,
    tabToParams: adminUsersTabToParams,
    extraParams,
    sourceScopeParams: {
      includeArchived: true,
      referenceTimestamp
    },
    serverPagination: true
  });

  const [managePlanUser, setManagePlanUser] = useState<AdminUser | null>(null);
  const impersonation = useAdminUserImpersonation();
  const setSuperAdminStatus = adminUsersHooks.useSetAdminUserSuperAdminStatus();
  const createAdminUserDialog = useCreateAdminUserDialog();

  const openManagePlan = useCallback((user: AdminUser) => {
    setManagePlanUser(user);
  }, []);

  const closeManagePlan = useCallback(() => {
    setManagePlanUser(null);
  }, []);

  const handleToggleAdminStatus = useCallback(
    async (user: AdminUser) => {
      const nextIsSuperAdmin = !user.isSuperAdmin;

      try {
        await setSuperAdminStatus.mutateAsync({
          userId: user.id,
          isSuperAdmin: nextIsSuperAdmin,
          referenceTimestamp
        });
        toast.success(
          t(
            nextIsSuperAdmin
              ? 'adminUsers.adminStatus.added'
              : 'adminUsers.adminStatus.removed'
          )
        );
      } catch (error) {
        handleError(error);
      }
    },
    [referenceTimestamp, setSuperAdminStatus, t]
  );

  const adminUsers = useAdminUsers({
    adminUsersData: tablePage.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    onOpenManagePlan: openManagePlan,
    onOpenImpersonate: impersonation.startImpersonation,
    onToggleAdminStatus: handleToggleAdminStatus,
    onOpenCreateUser: createAdminUserDialog.openDialog,
    impersonatingUserId: impersonation.impersonatingUserId,
    referenceTimestamp,
    columns
  });

  const dataTablePageProps = useMemo(
    (): DataTablePageProps<AdminUser, unknown, AdminUsersTabFilter> => ({
      tableId: 'admin-users',
      columns: adminUsers.columns,
      data: adminUsers.data,
      isLoading: adminUsers.isLoading,
      isFetching: adminUsers.isFetching,
      tabs: adminUsers.tabs,
      rowActions: adminUsers.rowActions,
      labels: adminUsers.labels,
      action: adminUsers.action,
      isSourceEmpty: tablePage.isSourceEmpty,
      isError: tablePage.isError,
      onRetry: tablePage.refetch,
      advancedFilters: tablePage.advancedFilters,
      onSearchChange: tablePage.onSearchChange,
      tabFilter: adminUsers.tabFilter,
      onTabFilterChange: adminUsers.handleTabFilterChange,
      columnSortMapping: tablePage.tableSort.columnSortMapping,
      onSortingChange: tablePage.tableSort.onSortingChange,
      serverPagination: tablePage.serverPagination,
      manualTabFilter: true
    }),
    [
      adminUsers.action,
      adminUsers.columns,
      adminUsers.data,
      adminUsers.handleTabFilterChange,
      adminUsers.isFetching,
      adminUsers.isLoading,
      adminUsers.labels,
      adminUsers.rowActions,
      adminUsers.tabFilter,
      adminUsers.tabs,
      tablePage.advancedFilters,
      tablePage.isError,
      tablePage.isSourceEmpty,
      tablePage.onSearchChange,
      tablePage.refetch,
      tablePage.serverPagination,
      tablePage.tableSort.columnSortMapping,
      tablePage.tableSort.onSortingChange
    ]
  );

  return {
    dataTablePageProps,
    managePlanDialog: {
      user: managePlanUser,
      isOpen: managePlanUser !== null,
      closeDialog: closeManagePlan
    },
    createAdminUserDialog
  };
}
