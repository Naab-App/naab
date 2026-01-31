import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '../auth';
import {
  type ClinicOptimisticContext,
  type InvitationOptimisticContext,
  type MemberOptimisticContext,
  type StaffOptimisticContext,
  onErrorClinic,
  onErrorInvitation,
  onErrorInviteStaff,
  onErrorMember,
  onMutateClinicAction,
  onMutateInvitationAction,
  onMutateInviteStaffAction,
  onMutateMemberAction,
  onSettledClinic,
  onSettledInvitation,
  onSettledMember
} from './cache-utils';
import { clinicsKeys } from './keys';
import {
  acceptClinicInvitationFn,
  cancelClinicInvitationFn,
  checkClinicSlugFn,
  createClinicFn,
  deleteClinicFn,
  deleteStaffMemberFn,
  getActiveClinicFn,
  getActiveClinicMemberFn,
  getActiveClinicMemberRoleFn,
  getClinicInvitationFn,
  getClinicsFn,
  getClinicsWithOwnerFn,
  hasClinicPermissionFn,
  inviteByCodeFn,
  inviteClinicMemberFn,
  leaveClinicFn,
  listClinicInvitationsFn,
  listClinicMembersFn,
  listClinicStaffFn,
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
  type ClinicListWithOwnerResponse,
  type ClinicsQueryOptions,
  type CreateClinicRequest,
  type CreateClinicResponse,
  type DeleteClinicResponse,
  type GetActiveClinicMemberResponse,
  type GetActiveClinicMemberRoleResponse,
  type GetActiveClinicResponse,
  type GetClinicInvitationResponse,
  type HasClinicPermissionRequest,
  type HasClinicPermissionResponse,
  type InviteByCodeRequest,
  type InviteByCodeResponse,
  type InviteClinicMemberRequest,
  type InviteClinicMemberResponse,
  type LeaveClinicRequest,
  type LeaveClinicResponse,
  type ListClinicInvitationsResponse,
  type ListClinicMembersResponse,
  type ListClinicStaffResponse,
  type ListUserInvitationsResponse,
  type RejectClinicInvitationRequest,
  type RejectClinicInvitationResponse,
  type RemoveClinicMemberRequest,
  type RemoveClinicMemberResponse,
  type SwitchClinicRequest,
  type SwitchClinicResponse,
  type UpdateClinicMemberRoleRequest,
  type UpdateClinicMemberRoleResponse,
  type UpdateClinicRequest,
  type UpdateClinicResponse
} from './types';

interface MutationCallbacks<TData, TVariables, TContext> {
  onMutate?: (
    variables: TVariables
  ) => Promise<TContext | undefined> | TContext | undefined;
  onSuccess?: (
    data: TData,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onError?: (
    error: Error,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
  onSettled?: (
    data: TData | undefined,
    error: Error | null,
    variables: TVariables,
    context: TContext | undefined
  ) => void;
}

export const clinics = {
  useGetClinics: (
    options?: ClinicsQueryOptions<Awaited<ReturnType<typeof getClinicsFn>>>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.list(),
      queryFn: () => getClinicsFn(),
      ...options
    });
  },
  useGetClinicsWithOwner: (
    options?: ClinicsQueryOptions<ClinicListWithOwnerResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.listWithOwner(),
      queryFn: () => getClinicsWithOwnerFn(),
      ...options
    });
  },
  useCreateClinic: (
    options?: MutationCallbacks<
      CreateClinicResponse,
      CreateClinicRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.create,
      mutationFn: createClinicFn,
      onMutate: async (newClinic) => {
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(newClinic);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorClinic(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },
  useUpdateClinic: (
    options?: MutationCallbacks<
      UpdateClinicResponse,
      UpdateClinicRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.update,
      mutationFn: updateClinicFn,
      onMutate: async (updates) => {
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(updates);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorClinic(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },
  useDeleteClinic: (
    options?: MutationCallbacks<
      DeleteClinicResponse,
      string,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.delete,
      mutationFn: deleteClinicFn,
      onMutate: async (clinicId) => {
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(clinicId);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorClinic(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },
  useSwitchClinic: (
    options?: MutationCallbacks<
      SwitchClinicResponse,
      SwitchClinicRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.switch,
      mutationFn: switchClinicFn,
      onMutate: async (request) => {
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorClinic(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },
  useGetActiveClinic: (
    options?: ClinicsQueryOptions<GetActiveClinicResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.active,
      queryFn: getActiveClinicFn,
      ...options
    });
  },
  useInviteClinicMember: (
    options?: MutationCallbacks<
      InviteClinicMemberResponse,
      InviteClinicMemberRequest,
      StaffOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.inviteMember,
      mutationFn: inviteClinicMemberFn,
      onMutate: async (request) => {
        await onMutateInvitationAction(queryClient);

        const optimisticInvitation = {
          id: `temp-${Date.now()}`,
          email: request.email,
          role: request.role,
          status: 'pending',
          expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
          organizationId: request.organizationId,
          inviterId: ''
        };

        const context = await onMutateInviteStaffAction(
          queryClient,
          optimisticInvitation
        );
        await options?.onMutate?.(request);
        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvitation(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorInviteStaff(queryClient, context);
        options?.onError?.(error, variables, context);
      }
    });
  },
  useCancelClinicInvitation: (
    options?: MutationCallbacks<
      CancelClinicInvitationResponse,
      CancelClinicInvitationRequest,
      InvitationOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.cancelInvitation,
      mutationFn: cancelClinicInvitationFn,
      onMutate: async (request) => {
        const context = await onMutateInvitationAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvitation(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorInvitation(queryClient, context);
        options?.onError?.(error, variables, context);
      }
    });
  },
  useAcceptClinicInvitation: (
    options?: MutationCallbacks<
      AcceptClinicInvitationResponse,
      AcceptClinicInvitationRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.acceptInvitation,
      mutationFn: acceptClinicInvitationFn,
      onMutate: async (request) => {
        await onMutateInvitationAction(queryClient);
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorClinic(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvitation(queryClient);
        onSettledClinic(queryClient);
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({
          queryKey: clinicsKeys.invitationsList()
        });
        queryClient.invalidateQueries({
          queryKey: clinicsKeys.userInvitations
        });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },
  useRejectClinicInvitation: (
    options?: MutationCallbacks<
      RejectClinicInvitationResponse,
      RejectClinicInvitationRequest,
      InvitationOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.rejectInvitation,
      mutationFn: rejectClinicInvitationFn,
      onMutate: async (request) => {
        const context = await onMutateInvitationAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvitation(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorInvitation(queryClient, context);
        options?.onError?.(error, variables, context);
      }
    });
  },
  useListClinicInvitations: (
    options?: ClinicsQueryOptions<ListClinicInvitationsResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.invitationsList(),
      queryFn: listClinicInvitationsFn,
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
      ...options
    });
  },
  useListUserInvitations: (
    options?: ClinicsQueryOptions<ListUserInvitationsResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.userInvitations,
      queryFn: listUserInvitationsFn,
      ...options
    });
  },
  useGetActiveClinicMember: (
    options?: ClinicsQueryOptions<GetActiveClinicMemberResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.activeMember,
      queryFn: getActiveClinicMemberFn,
      ...options
    });
  },
  useGetActiveClinicMemberRole: (
    options?: ClinicsQueryOptions<GetActiveClinicMemberRoleResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.activeMemberRole,
      queryFn: getActiveClinicMemberRoleFn,
      ...options
    });
  },
  useListClinicMembers: (
    options?: ClinicsQueryOptions<ListClinicMembersResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.membersList(),
      queryFn: listClinicMembersFn,
      ...options
    });
  },
  useListClinicStaff: (
    search?: string,
    options?: ClinicsQueryOptions<ListClinicStaffResponse>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.staffList(search),
      queryFn: () => listClinicStaffFn({ search }),
      ...options
    });
  },
  useRemoveClinicMember: (
    options?: MutationCallbacks<
      RemoveClinicMemberResponse,
      RemoveClinicMemberRequest,
      MemberOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.removeMember,
      mutationFn: removeClinicMemberFn,
      onMutate: async (request) => {
        const context = await onMutateMemberAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledMember(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorMember(queryClient, context);
        options?.onError?.(error, variables, context);
      }
    });
  },
  useDeleteStaffMember: (
    options?: MutationCallbacks<
      void,
      { organizationId: string; memberId: string },
      MemberOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.deleteStaffMember,
      mutationFn: async ({ organizationId, memberId }) => {
        await deleteStaffMemberFn(organizationId, memberId);
      },
      onMutate: async (variables) => {
        const context = await onMutateMemberAction(queryClient);
        await options?.onMutate?.(variables);
        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledMember(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorMember(queryClient, context);
        options?.onError?.(error, variables, context);
      }
    });
  },
  useUpdateClinicMemberRole: (
    options?: MutationCallbacks<
      UpdateClinicMemberRoleResponse,
      UpdateClinicMemberRoleRequest,
      MemberOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.updateMemberRole,
      mutationFn: updateClinicMemberRoleFn,
      onMutate: async (request) => {
        const context = await onMutateMemberAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledMember(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorMember(queryClient, context);
        options?.onError?.(error, variables, context);
      }
    });
  },
  useLeaveClinic: (
    options?: MutationCallbacks<
      LeaveClinicResponse,
      LeaveClinicRequest,
      ClinicOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.leave,
      mutationFn: leaveClinicFn,
      onMutate: async (request) => {
        await onMutateInvitationAction(queryClient);
        await onMutateMemberAction(queryClient);
        const context = await onMutateClinicAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorClinic(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvitation(queryClient);
        onSettledMember(queryClient);
        onSettledClinic(queryClient);
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },
  useCheckClinicSlug: (
    options?: MutationCallbacks<
      CheckClinicSlugResponse,
      CheckClinicSlugRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: clinicsKeys.checkSlug,
      mutationFn: checkClinicSlugFn,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  },
  useHasClinicPermission: (
    options?: MutationCallbacks<
      HasClinicPermissionResponse,
      HasClinicPermissionRequest | undefined,
      void
    >
  ) => {
    return useMutation({
      mutationKey: clinicsKeys.hasPermission,
      mutationFn: hasClinicPermissionFn,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  },
  useInviteByCode: (
    options?: MutationCallbacks<
      InviteByCodeResponse,
      InviteByCodeRequest,
      InvitationOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: clinicsKeys.inviteByCode,
      mutationFn: inviteByCodeFn,
      onMutate: async (request) => {
        const context = await onMutateInvitationAction(queryClient);
        await options?.onMutate?.(request);
        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledInvitation(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorInvitation(queryClient, context);
        options?.onError?.(error, variables, context);
      }
    });
  }
};
