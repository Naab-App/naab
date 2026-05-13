import { api as convexApi } from '@/lib/convex/api';
import {
  invalidateConvexQueriesForFunctionNames,
  syncEntityInConvexListQueries
} from '@/lib/convex/cache-updates';
import { queries as adminUserQueries } from '@/lib/convex/data/admin-users/queries';
import type {
  AdminUserResponse,
  AdminUsersQueryOptions,
  ArchiveAdminUserRequest,
  ArchiveAdminUserResponse,
  CreateAdminUserImpersonationTicketRequest,
  CreateAdminUserImpersonationTicketResponse,
  CreateVerifiedPasswordUserRequest,
  CreateVerifiedPasswordUserResponse,
  GetAdminUsersQueryParams,
  SetAdminUserSuperAdminStatusRequest,
  SetAdminUserSuperAdminStatusResponse
} from '@/lib/convex/data/admin-users/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import {
  type QueryClient,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { useAction } from 'convex/react';
import { getFunctionName } from 'convex/server';

const ADMIN_USER_QUERY_NAMES = new Set([
  getFunctionName(convexApi.adminUsers.getCurrentImpersonation),
  getFunctionName(convexApi.adminUsers.list),
  getFunctionName(convexApi.adminUsers.get),
  getFunctionName(convexApi.adminUsers.listClinicsForUser)
]);
const ADMIN_USER_LIST_QUERY_NAME = getFunctionName(convexApi.adminUsers.list);

function invalidateAdminUserConvexQueries(
  queryClient: QueryClient
): Promise<void> {
  return invalidateConvexQueriesForFunctionNames(
    queryClient,
    ADMIN_USER_QUERY_NAMES
  );
}

function refreshAdminUserQueriesInBackground(queryClient: QueryClient) {
  void invalidateAdminUserConvexQueries(queryClient);
}

function syncAdminUserToCache(
  queryClient: QueryClient,
  adminUser: AdminUserResponse
) {
  queryClient.setQueryData(
    adminUserQueries.detail(adminUser.id).queryKey,
    adminUser
  );
  syncEntityInConvexListQueries<AdminUserResponse>(
    queryClient,
    ADMIN_USER_LIST_QUERY_NAME,
    adminUser
  );
}

export const hooks = {
  useGetCurrentImpersonation: (options?: AdminUsersQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...adminUserQueries.currentImpersonation(undefined, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetAdminUser: (userId: string, options?: AdminUsersQueryOptions) => {
    const isEnabled = !!userId && (options?.enabled ?? true);
    const query = useQuery({
      ...adminUserQueries.detail(userId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetAdminUsers: (
    params?: GetAdminUsersQueryParams,
    options?: AdminUsersQueryOptions
  ) => {
    const query = useQuery({
      ...adminUserQueries.list(params, options?.enabled)
    });

    return {
      ...query,
      isPending: (options?.enabled ?? true) && query.isPending
    };
  },

  useGetAdminUserClinics: (
    userId: string,
    options?: AdminUsersQueryOptions
  ) => {
    const isEnabled = !!userId && (options?.enabled ?? true);
    const query = useQuery({
      ...adminUserQueries.clinicsForUser(userId, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useArchiveAdminUser: (
    options?: MutationCallbacks<
      ArchiveAdminUserResponse,
      ArchiveAdminUserRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const archiveAdminUser = useConvexMutation(convexApi.adminUsers.archive);

    return useConvexMutationRequest({
      mutation: (body: ArchiveAdminUserRequest) => archiveAdminUser(body),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncAdminUserToCache(queryClient, data);
        refreshAdminUserQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCreateAdminUserImpersonationTicket: (
    options?: MutationCallbacks<
      CreateAdminUserImpersonationTicketResponse,
      CreateAdminUserImpersonationTicketRequest,
      void
    >
  ) => {
    const createImpersonationTicket = useConvexMutation(
      convexApi.adminUsers.createImpersonationTicket
    );

    return useConvexMutationRequest({
      mutation: (body: CreateAdminUserImpersonationTicketRequest) =>
        createImpersonationTicket(body),
      ...options
    });
  },

  useSetAdminUserSuperAdminStatus: (
    options?: MutationCallbacks<
      SetAdminUserSuperAdminStatusResponse,
      SetAdminUserSuperAdminStatusRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const setSuperAdminStatus = useConvexMutation(
      convexApi.adminUsers.setSuperAdminStatus
    );

    return useConvexMutationRequest({
      mutation: (body: SetAdminUserSuperAdminStatusRequest) =>
        setSuperAdminStatus(body),
      ...options,
      onSuccess: async (data, variables, context) => {
        syncAdminUserToCache(queryClient, data);
        refreshAdminUserQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useCreateVerifiedPasswordUser: (
    options?: MutationCallbacks<
      CreateVerifiedPasswordUserResponse,
      CreateVerifiedPasswordUserRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const createVerifiedPasswordUser = useAction(
      convexApi.adminUsers.createVerifiedPasswordUser
    );

    return useConvexMutationRequest({
      mutation: (body: CreateVerifiedPasswordUserRequest) =>
        createVerifiedPasswordUser(body),
      ...options,
      onSuccess: async (data, variables, context) => {
        refreshAdminUserQueriesInBackground(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};

export const adminUsers = hooks;
