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
import {
  queryClient,
  refreshConvexClientAuthFromStoredTokens
} from '@/lib/convex/client';
import {
  type AdminUserListResponse,
  type AdminUserSortBy,
  type GetAdminUsersQueryParams,
  adminUserListPageQuery,
  adminUsers as adminUsersHooks
} from '@/lib/convex/data/admin-users';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { hooks as subscriptionsHooks } from '@/lib/convex/data/subscriptions';
import { handleAppError } from '@/lib/errors';
import type { AdminUsersTabFilter } from '@/schemas/routes/_admin/users';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { getAdminUsersFilterFields } from '@/constants/pages/_admin/users/filter-fields';
import type { ColumnSortMapping } from '@/hooks/common/sorting';
import { useTablePageQuery } from '@/hooks/common/table-page-query';
import { type AdminUser, useAdminUsers } from '@/hooks/pages/_admin/users';
import { useCreateAdminUserDialog } from '@/hooks/pages/_admin/users/create-admin-user-dialog';

const DEFAULT_TAB_FILTER: AdminUsersTabFilter = 'all';

const COLUMN_SORT_MAPPING: ColumnSortMapping<AdminUserSortBy> = {
  name: 'name',
  joinedAt: 'joinedAt',
  lastSeenAt: 'lastSeenAt',
  archivedAt: 'isArchived'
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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tab, filters } = useSearch({ from: '/_admin/users' });
  const filterFields = useMemo(() => getAdminUsersFilterFields(t), [t]);
  const [referenceTimestamp] = useState(() => Date.now());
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
    filterFields,
    feature: 'admin-users',
    columnSortMapping: COLUMN_SORT_MAPPING,
    query: adminUserListPageQuery,
    tabToParams: adminUsersTabToParams,
    extraParams,
    sourceQueryParams: {
      includeArchived: true,
      referenceTimestamp,
      limit: 1
    }
  });

  const [managePlanUser, setManagePlanUser] = useState<AdminUser | null>(null);
  const [extendTrialUser, setExtendTrialUser] = useState<AdminUser | null>(
    null
  );
  const [impersonateUser, setImpersonateUser] = useState<AdminUser | null>(
    null
  );
  const authActions = authHooks.useAuthActions();
  const createImpersonationTicket =
    adminUsersHooks.useCreateAdminUserImpersonationTicket();
  const endUserTrial = subscriptionsHooks.useAdminEndUserTrial();
  const setUserSubscriptionEnded =
    subscriptionsHooks.useAdminSetUserSubscriptionEnded();

  const createAdminUserDialog = useCreateAdminUserDialog();

  const openManagePlan = useCallback((user: AdminUser) => {
    setManagePlanUser(user);
  }, []);

  const closeManagePlan = useCallback(() => {
    setManagePlanUser(null);
  }, []);

  const openExtendTrial = useCallback((user: AdminUser) => {
    setExtendTrialUser(user);
  }, []);

  const closeExtendTrial = useCallback(() => {
    setExtendTrialUser(null);
  }, []);

  const openImpersonate = useCallback((user: AdminUser) => {
    setImpersonateUser(user);
  }, []);

  const closeImpersonate = useCallback(() => {
    setImpersonateUser(null);
  }, []);

  const confirmImpersonation = useCallback(
    async (clinicId: string) => {
      if (!impersonateUser) {
        return;
      }

      try {
        if (!saveAdminImpersonationReturnSession()) {
          throw new Error(
            t('adminUsers.impersonateDialog.sessionPreserveError')
          );
        }

        const ticket = await createImpersonationTicket.mutateAsync({
          targetUserId: impersonateUser.id,
          clinicId
        });
        const result = await authActions.signIn('admin-impersonation', {
          ticket: ticket.ticket
        });
        if (!result.signingIn) {
          throw new Error(t('adminUsers.impersonateDialog.startError'));
        }

        clearConvexAuthSession();
        await queryClient.cancelQueries();
        refreshConvexClientAuthFromStoredTokens();
        clearPersistedQueryCache();

        const impersonatedSession = await waitForConvexAuthSessionUser(
          impersonateUser.id
        );
        if (impersonatedSession.user?.id !== impersonateUser.id) {
          throw new Error(t('adminUsers.impersonateDialog.startError'));
        }
        toast.success(t('adminUsers.impersonateDialog.saved'));
        setImpersonateUser(null);
        await navigate({ to: '/dashboard', replace: true });
      } catch (error) {
        removeAdminImpersonationReturnSession();
        handleAppError(error);
      }
    },
    [authActions, createImpersonationTicket, impersonateUser, navigate, t]
  );

  const handleEndTrial = useCallback(
    async (user: AdminUser) => {
      try {
        await endUserTrial.mutateAsync({ userId: user.id });
        toast.success(t('adminUsers.endTrial.saved'));
      } catch (error) {
        handleAppError(error);
      }
    },
    [endUserTrial, t]
  );

  const handleToggleSubscriptionEnded = useCallback(
    async (user: AdminUser, ended: boolean) => {
      const clinicId = user.subscription?.clinicId ?? user.currentClinicId;
      if (!clinicId) {
        return;
      }

      try {
        await setUserSubscriptionEnded.mutateAsync({
          userId: user.id,
          clinicId,
          ended
        });
        toast.success(
          t(
            ended
              ? 'adminUsers.subscriptionEnded.saved'
              : 'adminUsers.subscriptionRestored.saved'
          )
        );
      } catch (error) {
        handleAppError(error);
      }
    },
    [setUserSubscriptionEnded, t]
  );

  const adminUsers = useAdminUsers({
    adminUsersData: tablePage.data,
    isLoading: tablePage.isLoading,
    isFetching: tablePage.isFetching,
    tabFilter: tablePage.tabFilter,
    onTabFilterChange: tablePage.onTabFilterChange,
    onOpenManagePlan: openManagePlan,
    onOpenExtendTrial: openExtendTrial,
    onOpenImpersonate: openImpersonate,
    onEndTrial: handleEndTrial,
    onToggleSubscriptionEnded: handleToggleSubscriptionEnded,
    onOpenCreateUser: createAdminUserDialog.openDialog,
    referenceTimestamp
  });

  return {
    adminUsers,
    advancedFilters: tablePage.advancedFilters,
    onSearchChange: tablePage.onSearchChange,
    isSourceEmpty: tablePage.isSourceEmpty,
    tableSort: tablePage.tableSort,
    managePlanDialog: {
      user: managePlanUser,
      isOpen: !!managePlanUser,
      closeDialog: closeManagePlan
    },
    extendTrialDialog: {
      user: extendTrialUser,
      isOpen: !!extendTrialUser,
      closeDialog: closeExtendTrial
    },
    impersonateDialog: {
      user: impersonateUser,
      isOpen: !!impersonateUser,
      isProcessing: createImpersonationTicket.isPending,
      closeDialog: closeImpersonate,
      confirm: confirmImpersonation
    },
    createAdminUserDialog
  };
}
