import { type UseMutationOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '../auth';
import {
  onErrorClinic,
  onMutateClinicAction,
  onMutateInvitationAction,
  onMutateMemberAction,
  onSettledClinic,
  onSettledInvitation,
  onSettledMember,
  type ClinicOptimisticContext
} from './cache-utils';
import { clinicsKeys } from './keys';
import {
  acceptClinicInvitationFn,
  cancelClinicInvitationFn,
  checkClinicSlugFn,
  createClinicFn,
  deleteClinicFn,
  getActiveClinicFn,
  getActiveClinicMemberFn,
  getActiveClinicMemberRoleFn,
  getClinicsFn,
  getClinicInvitationFn,
  hasClinicPermissionFn,
  inviteClinicMemberFn,
  leaveClinicFn,
  listClinicInvitationsFn,
  listClinicMembersFn,
  listUserInvitationsFn,
  rejectClinicInvitationFn,
  removeClinicMemberFn,
  switchClinicFn,
  updateClinicFn,
  updateClinicMemberRoleFn
} from './requests';
import {
  type AcceptClinicInvitationRequest,
  type AcceptClinicInvitationResponse,
  type CancelClinicInvitationRequest,
  type CancelClinicInvitationResponse,
  type CheckClinicSlugRequest,
  type CheckClinicSlugResponse,
  type ClinicsQueryOptions,
  type CreateClinicRequest,
  type CreateClinicResponse,
  type DeleteClinicResponse,
  type GetActiveClinicResponse,
  type GetActiveClinicMemberResponse,
  type GetActiveClinicMemberRoleResponse,
  type GetClinicInvitationResponse,
  type HasClinicPermissionRequest,
  type HasClinicPermissionResponse,
  type InviteClinicMemberRequest,
  type InviteClinicMemberResponse,
  type LeaveClinicRequest,
  type LeaveClinicResponse,
  type ListClinicInvitationsResponse,
  type ListClinicMembersResponse,
  type ListUserInvitationsResponse,
  type RejectClinicInvitationRequest,
  type RejectClinicInvitationResponse,
  type RemoveClinicMemberRequest,
  type RemoveClinicMemberResponse,
  type SwitchClinicRequest,
  type SwitchClinicResponse,
  type UpdateClinicRequest,
  type UpdateClinicResponse,
  type UpdateClinicMemberRoleRequest,
  type UpdateClinicMemberRoleResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

export const clinics = {
  useGetClinics: (
    options?: ClinicsQueryOptions<Awaited<ReturnType<typeof getClinicsFn>>>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.list(),
      queryFn: () => getClinicsFn(),
      staleTime: STALE_TIME,
      ...options
    });
  },
  useCreateClinic: (
    options?: UseMutationOptions<
      CreateClinicResponse,
      Error,
      CreateClinicRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.create,
      mutationFn: createClinicFn,
      onMutate: async (newClinic, mutationCtx) => {
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(newClinic, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorClinic(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },
  useUpdateClinic: (
    options?: UseMutationOptions<
      UpdateClinicResponse,
      Error,
      UpdateClinicRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.update,
      mutationFn: updateClinicFn,
      onMutate: async (updates, mutationCtx) => {
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(updates, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorClinic(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },
  useDeleteClinic: (
    options?: UseMutationOptions<
      DeleteClinicResponse,
      Error,
      string,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.delete,
      mutationFn: deleteClinicFn,
      onMutate: async (clinicId, mutationCtx) => {
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(clinicId, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorClinic(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },
  useSwitchClinic: (
    options?: UseMutationOptions<
      SwitchClinicResponse,
      Error,
      SwitchClinicRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.switch,
      mutationFn: switchClinicFn,
      onMutate: async (request, mutationCtx) => {
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorClinic(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },
  useGetActiveClinic: (
    options?: ClinicsQueryOptions<GetActiveClinicResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.active,
      queryFn: getActiveClinicFn,
      staleTime: STALE_TIME,
      ...options
    });
  },

  // --- Invitations ---

  useInviteClinicMember: (
    options?: UseMutationOptions<
      InviteClinicMemberResponse,
      Error,
      InviteClinicMemberRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.inviteMember,
      mutationFn: inviteClinicMemberFn,
      onMutate: async (request, mutationCtx) => {
        await onMutateInvitationAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledInvitation(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useCancelClinicInvitation: (
    options?: UseMutationOptions<
      CancelClinicInvitationResponse,
      Error,
      CancelClinicInvitationRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.cancelInvitation,
      mutationFn: cancelClinicInvitationFn,
      onMutate: async (request, mutationCtx) => {
        await onMutateInvitationAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledInvitation(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useAcceptClinicInvitation: (
    options?: UseMutationOptions<
      AcceptClinicInvitationResponse,
      Error,
      AcceptClinicInvitationRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.acceptInvitation,
      mutationFn: acceptClinicInvitationFn,
      onMutate: async (request, mutationCtx) => {
        await onMutateInvitationAction(queryClient);
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorClinic(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledInvitation(queryClient);
        onSettledClinic(queryClient);
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.invitationsList() });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.userInvitations });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useRejectClinicInvitation: (
    options?: UseMutationOptions<
      RejectClinicInvitationResponse,
      Error,
      RejectClinicInvitationRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.rejectInvitation,
      mutationFn: rejectClinicInvitationFn,
      onMutate: async (request, mutationCtx) => {
        await onMutateInvitationAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledInvitation(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useListClinicInvitations: (
    options?: ClinicsQueryOptions<ListClinicInvitationsResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.invitationsList(),
      queryFn: listClinicInvitationsFn,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetClinicInvitation: (
    invitationId: string,
    options?: ClinicsQueryOptions<GetClinicInvitationResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.invitationDetail(invitationId),
      queryFn: () => getClinicInvitationFn({ id: invitationId }),
      enabled: !!invitationId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useListUserInvitations: (
    options?: ClinicsQueryOptions<ListUserInvitationsResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.userInvitations,
      queryFn: listUserInvitationsFn,
      staleTime: STALE_TIME,
      ...options
    });
  },

  // --- Members ---

  useGetActiveClinicMember: (
    options?: ClinicsQueryOptions<GetActiveClinicMemberResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.activeMember,
      queryFn: getActiveClinicMemberFn,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetActiveClinicMemberRole: (
    options?: ClinicsQueryOptions<GetActiveClinicMemberRoleResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.activeMemberRole,
      queryFn: getActiveClinicMemberRoleFn,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useListClinicMembers: (
    options?: ClinicsQueryOptions<ListClinicMembersResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.membersList(),
      queryFn: listClinicMembersFn,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useRemoveClinicMember: (
    options?: UseMutationOptions<
      RemoveClinicMemberResponse,
      Error,
      RemoveClinicMemberRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.removeMember,
      mutationFn: removeClinicMemberFn,
      onMutate: async (request, mutationCtx) => {
        await onMutateMemberAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledMember(queryClient);
        queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMember });
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useUpdateClinicMemberRole: (
    options?: UseMutationOptions<
      UpdateClinicMemberRoleResponse,
      Error,
      UpdateClinicMemberRoleRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.updateMemberRole,
      mutationFn: updateClinicMemberRoleFn,
      onMutate: async (request, mutationCtx) => {
        await onMutateMemberAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledMember(queryClient);
        queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMember });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMemberRole });
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      }
    });
  },

  useLeaveClinic: (
    options?: UseMutationOptions<
      LeaveClinicResponse,
      Error,
      LeaveClinicRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.leave,
      mutationFn: leaveClinicFn,
      onMutate: async (request, mutationCtx) => {
        await onMutateInvitationAction(queryClient);
        await onMutateMemberAction(queryClient);
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(request, mutationCtx);
        return context;
      },
      onError: (error, variables, onMutateResult, mutationCtx) => {
        onErrorClinic(queryClient, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, mutationCtx);
      },
      onSettled: (data, error, variables, onMutateResult, mutationCtx) => {
        onSettledInvitation(queryClient);
        onSettledMember(queryClient);
        onSettledClinic(queryClient);
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSettled?.(data, error, variables, onMutateResult, mutationCtx);
      },
      onSuccess: (data, variables, onMutateResult, mutationCtx) => {
        options?.onSuccess?.(data, variables, onMutateResult, mutationCtx);
      }
    });
  },

  // --- Utilities / permissions ---

  useCheckClinicSlug: (
    options?: UseMutationOptions<CheckClinicSlugResponse, Error, CheckClinicSlugRequest>
  ) => {
    return useMutation({
      mutationKey: clinicsKeys.checkSlug,
      mutationFn: checkClinicSlugFn,
      ...options
    });
  },

  useHasClinicPermission: (
    options?: UseMutationOptions<
      HasClinicPermissionResponse,
      Error,
      HasClinicPermissionRequest | undefined
    >
  ) => {
    return useMutation({
      mutationKey: clinicsKeys.hasPermission,
      mutationFn: hasClinicPermissionFn,
      ...options
    });
  }
};
