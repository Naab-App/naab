import { useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import {
  applyOptimisticClinicProfileUpdateToCache,
  syncClinicProfileMutationToCache
} from '@/lib/convex/optimistics';
import { clinicsClient } from '@/lib/convex/clinics-client-functions';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { queries as clinicQueries } from '@/lib/convex/data/clinics/queries';
import type {
  CheckClinicSlugRequest,
  CheckClinicSlugResponse,
  ClinicListWithOwnerResponse,
  ClinicsQueryOptions,
  CreateClinicRequest,
  CreateClinicResponse,
  DeleteClinicResponse,
  GetActiveClinicResponse,
  InviteByCodeRequest,
  InviteByCodeResponse,
  LeaveClinicRequest,
  LeaveClinicResponse,
  SetActiveClinicRequest,
  SetActiveClinicResponse,
  SwitchClinicRequest,
  SwitchClinicResponse,
  TransferClinicOwnershipRequest,
  TransferClinicOwnershipResponse,
  UpdateClinicRequest,
  UpdateClinicResponse
} from '@/lib/convex/data/clinics/types';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  useAsyncRequest,
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { useQuery, useQueryClient } from '@tanstack/react-query';

function resolveEnabled(enabled: unknown) {
  return enabled !== false;
}

const hooks = {
  useGetClinics: (options?: ClinicsQueryOptions) => {
    const isEnabled = resolveEnabled(options?.enabled);
    const query = useQuery({
      ...clinicQueries.list(undefined, isEnabled)
    });

    return {
      ...query,
      isLoading: isEnabled && query.isLoading,
      isPending: isEnabled && query.isPending
    };
  },

  useGetClinicsWithOwner: (options?: ClinicsQueryOptions) => {
    const isEnabled = resolveEnabled(options?.enabled);
    const query = useQuery({
      ...clinicQueries.list(undefined, isEnabled),
      select: (list): ClinicListWithOwnerResponse =>
        list.map((clinic) => ({
          id: clinic.id,
          name: clinic.name,
          slug: clinic.slug,
          logo: clinic.logo,
          ownerName: null,
          createdAt: new Date(0).toISOString(),
          hasAccess: clinic.hasAccess,
          isTrialExpired: clinic.isTrialExpired
        }))
    });

    return {
      ...query,
      isLoading: isEnabled && query.isLoading,
      isPending: isEnabled && query.isPending
    };
  },

  useGetActiveClinicSelection: (options?: ClinicsQueryOptions) => {
    const isEnabled = resolveEnabled(options?.enabled);
    const query = useQuery({
      ...clinicQueries.active(undefined, isEnabled)
    });

    return {
      ...query,
      isLoading: isEnabled && query.isLoading && query.data === undefined,
      isPending: isEnabled && query.isPending && query.data === undefined
    };
  },

  useGetActiveClinic: (options?: ClinicsQueryOptions) => {
    const isEnabled = resolveEnabled(options?.enabled);
    const activeQuery = useQuery({
      ...clinicQueries.active(undefined, isEnabled)
    });
    const active = activeQuery.data;
    const detailQuery = useQuery({
      ...clinicQueries.detail(undefined, isEnabled && !!active)
    });
    const branchesQuery = branchesHooks.useGetBranchCollection(
      active ? { clinicId: active.id } : undefined,
      { enabled: isEnabled && !!active }
    );
    const data = useMemo((): GetActiveClinicResponse | undefined => {
      const detail = detailQuery.data;
      const branches = branchesQuery.data;
      if (!active || !detail || !branches) {
        return undefined;
      }

      const mappedBranches = branches.map((branch) => ({
        id: branch.id,
        name: branch.name,
        code: branch.code,
        isMain: branch.isMain
      }));

      return {
        id: String(detail._id),
        name: detail.name,
        slug: detail.slug,
        logo: detail.logo ?? null,
        branchesCount: mappedBranches.length,
        branches: mappedBranches
      };
    }, [active, branchesQuery.data, detailQuery.data]);
    const isLoading =
      isEnabled &&
      (activeQuery.isLoading ||
        (!!active && (detailQuery.isLoading || branchesQuery.isLoading)));

    return {
      data,
      isLoading,
      isPending: isLoading
    };
  },

  useCreateClinic: (
    options?: MutationCallbacks<CreateClinicResponse, CreateClinicRequest, void>
  ) => {
    const createClinic = useConvexMutation(convexApi.clinics.create);

    return useConvexMutationRequest({
      mutation: (body: CreateClinicRequest) => createClinic(body),
      ...options
    });
  },

  useUpdateClinic: (
    options?: MutationCallbacks<
      UpdateClinicResponse,
      { clinicId: string; body: UpdateClinicRequest },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateClinic = useConvexMutation(
      convexApi.settings.updateClinicProfile
    );

    return useConvexMutationRequest({
      mutation: async ({ clinicId, body }) => {
        const snapshot = applyOptimisticClinicProfileUpdateToCache(
          queryClient,
          {
            id: clinicId,
            ...body
          }
        );

        try {
          return await updateClinic({ clinicId, ...body });
        } catch (error) {
          snapshot.rollback();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await syncClinicProfileMutationToCache(queryClient, data);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeleteClinic: (
    options?: MutationCallbacks<DeleteClinicResponse, string, void>
  ) => {
    return useAsyncRequest({
      request: clinicsClient.deleteClinic,
      ...options
    });
  },

  useSetActiveClinic: (
    options?: MutationCallbacks<
      SetActiveClinicResponse,
      SetActiveClinicRequest,
      void
    >
  ) => {
    const setActiveClinic = useConvexMutation(convexApi.clinics.setActive);

    return useConvexMutationRequest({
      mutation: (body: SetActiveClinicRequest) => setActiveClinic(body),
      ...options
    });
  },

  useSwitchClinic: (
    options?: MutationCallbacks<SwitchClinicResponse, SwitchClinicRequest, void>
  ) => {
    return useAsyncRequest({
      request: clinicsClient.switchClinic,
      ...options
    });
  },

  useListUserInvitations: (options?: ClinicsQueryOptions) => {
    const isEnabled = resolveEnabled(options?.enabled);
    const query = useQuery({
      ...clinicQueries.userInvitations(undefined, isEnabled)
    });

    return {
      ...query,
      isLoading: isEnabled && query.isLoading,
      isPending: isEnabled && query.isPending
    };
  },

  useLeaveClinic: (
    options?: MutationCallbacks<LeaveClinicResponse, LeaveClinicRequest, void>
  ) => {
    const leaveClinic = useConvexMutation(convexApi.clinics.leave);

    return useConvexMutationRequest({
      mutation: (_body: LeaveClinicRequest) => leaveClinic({}),
      ...options
    });
  },

  useCheckClinicSlug: (
    options?: MutationCallbacks<
      CheckClinicSlugResponse,
      CheckClinicSlugRequest,
      void
    >
  ) => {
    return useAsyncRequest({
      request: clinicsClient.checkClinicSlug,
      ...options
    });
  },

  useInviteByCode: (
    options?: MutationCallbacks<InviteByCodeResponse, InviteByCodeRequest, void>
  ) => {
    return useAsyncRequest({
      request: clinicsClient.inviteByCode,
      ...options
    });
  },

  useGetEligibleOwners: (options?: ClinicsQueryOptions) => {
    const isEnabled = resolveEnabled(options?.enabled);
    const activeQuery = useQuery({
      ...clinicQueries.active(undefined, isEnabled)
    });
    const ownersQuery = useQuery({
      ...clinicQueries.eligibleOwners(undefined, isEnabled)
    });
    const data = useMemo(() => {
      if (activeQuery.data === undefined || ownersQuery.data === undefined) {
        return undefined;
      }
      if (!activeQuery.data) {
        return { owners: [] };
      }

      return {
        owners: ownersQuery.data.owners.filter(
          (owner) => owner.organizationId === activeQuery.data?.id
        )
      };
    }, [activeQuery.data, ownersQuery.data]);
    const isLoading = isEnabled && data === undefined;

    return { data, isLoading, isPending: isLoading };
  },

  useTransferClinicOwnership: (
    options?: MutationCallbacks<
      TransferClinicOwnershipResponse,
      TransferClinicOwnershipRequest,
      void
    >
  ) => {
    const transferOwnership = useConvexMutation(
      convexApi.clinics.transferOwnership
    );

    return useConvexMutationRequest({
      mutation: (body: TransferClinicOwnershipRequest) =>
        transferOwnership(body),
      ...options
    });
  }
};

export const clinics = hooks;
