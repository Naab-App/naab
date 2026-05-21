import { useCallback, useMemo, useState } from 'react';
import {
  removeAdminImpersonationReturnSession,
  saveAdminImpersonationReturnSession
} from '@/lib/convex/admin-impersonation-session';
import {
  clearConvexAuthSession,
  clearPersistedQueryCache,
  waitForConvexAuthSessionUser
} from '@/lib/convex/auth-session';
import { refreshConvexClientAuthFromStoredTokens } from '@/lib/convex/client';
import {
  type AdminUserListItem,
  type AdminUserListResponse,
  type AdminUserSortBy,
  type GetAdminUsersQueryParams,
  adminUserListPageQuery,
  adminUsers as adminUsersHooks
} from '@/lib/convex/data/admin-users';
import type { ColumnDef } from '@tanstack/react-table';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { getErrorMessage, handleError } from '@/lib/errors';
import type { AdminUsersTabFilter } from '@/schemas/routes/_admin/users';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import {
  type AdminUser,
  buildAdminUsersColumns,
  useAdminUsers
} from '@/hooks/pages/_admin/users';
import { useCreateAdminUserDialog } from '@/hooks/pages/_admin/users/create-admin-user-dialog';
import { getAdminUsersReferenceTimestampMs } from '@/utils/common/admin-users-reference-timestamp';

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
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_admin/users' });
  const columns = useMemo(
    () => buildAdminUsersColumns(t, i18n.language),
    [i18n.language, t]
  );
  const referenceTimestamp = useMemo(
    () => getAdminUsersReferenceTimestampMs(),
    []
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
  const [impersonatingUserId, setImpersonatingUserId] = useState<string | null>(
    null
  );
  const authActions = authHooks.useAuthActions();
  const createImpersonationTicket =
    adminUsersHooks.useCreateAdminUserImpersonationTicket();
  const setSuperAdminStatus = adminUsersHooks.useSetAdminUserSuperAdminStatus();
  const createAdminUserDialog = useCreateAdminUserDialog();

  const openManagePlan = useCallback((user: AdminUser) => {
    setManagePlanUser(user);
  }, []);

  const closeManagePlan = useCallback(() => {
    setManagePlanUser(null);
  }, []);

  const startImpersonation = useCallback(
    async (user: AdminUser) => {
      if (impersonatingUserId !== null) {
        return;
      }

      const clinicId = user.defaultClinicId ?? user.currentClinicId;
      if (!clinicId) {
        toast.info(t('adminUsers.impersonateDialog.noClinics'));

        return;
      }

      setImpersonatingUserId(user.id);
      const toastId = toast.defaultLayer.loading(
        t('adminUsers.impersonateDialog.confirm'),
        { duration: Number.POSITIVE_INFINITY }
      );

      try {
        if (!saveAdminImpersonationReturnSession()) {
          throw new Error(
            t('adminUsers.impersonateDialog.sessionPreserveError')
          );
        }

        const ticket = await createImpersonationTicket.mutateAsync({
          targetUserId: user.id,
          clinicId
        });
        const result = await authActions.signIn('admin-impersonation', {
          ticket: ticket.ticket
        });
        if (!result.signingIn) {
          throw new Error(t('adminUsers.impersonateDialog.startError'));
        }

        clearConvexAuthSession();
        refreshConvexClientAuthFromStoredTokens();
        await clearPersistedQueryCache();

        const impersonatedSession = await waitForConvexAuthSessionUser(user.id);
        if (impersonatedSession.user?.id !== user.id) {
          throw new Error(t('adminUsers.impersonateDialog.startError'));
        }
        toast.defaultLayer.success(t('adminUsers.impersonateDialog.saved'), {
          id: toastId,
          duration: 4000
        });
        await navigate({ to: '/dashboard', replace: true });
      } catch (error) {
        removeAdminImpersonationReturnSession();
        toast.defaultLayer.error(getErrorMessage(error), {
          id: toastId,
          duration: 5000
        });
      } finally {
        setImpersonatingUserId(null);
      }
    },
    [authActions, createImpersonationTicket, impersonatingUserId, navigate, t]
  );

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
    onOpenImpersonate: startImpersonation,
    onToggleAdminStatus: handleToggleAdminStatus,
    onOpenCreateUser: createAdminUserDialog.openDialog,
    impersonatingUserId,
    referenceTimestamp,
    columns
  });

  return {
    adminUsers,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty: tablePage.isSourceEmpty,
    isError: tablePage.isError,
    onRetry: tablePage.refetch,
    tableSort: tablePage.tableSort,
    serverPagination: tablePage.serverPagination,
    managePlanDialog: {
      user: managePlanUser,
      isOpen: !!managePlanUser,
      closeDialog: closeManagePlan
    },
    impersonateDialog: {
      isProcessing: impersonatingUserId !== null
    },
    createAdminUserDialog
  };
}
