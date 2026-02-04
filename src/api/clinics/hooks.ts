import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { auth } from '../auth';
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
import { clinicsKeys, keys } from './keys';
import { functions } from './requests';
import {
  type AcceptClinicInvitationRequest,
  type AcceptClinicInvitationResponse,
  type CancelClinicInvitationRequest,
  type CancelClinicInvitationResponse,
  type CheckClinicSlugRequest,
  type CheckClinicSlugResponse,
  type ClinicListWithOwnerResponse,
  type ClinicsQueryOptions,
  type ConfirmTransferRequest,
  type ConfirmTransferResponse,
  type CreateClinicRequest,
  type CreateClinicResponse,
  type DeleteClinicResponse,
  type EligibleOwnersResponse,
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
  type ListClinicStaffParams,
  type ListClinicStaffResponse,
  type ListUserInvitationsResponse,
  type RejectClinicInvitationRequest,
  type RejectClinicInvitationResponse,
  type RemoveClinicMemberRequest,
  type RemoveClinicMemberResponse,
  type RequestTransferOtpRequest,
  type RequestTransferOtpResponse,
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

export const hooks = {
  useGetClinics: (
    options?: ClinicsQueryOptions<
      Awaited<ReturnType<typeof functions.getClinics>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(),
      queryFn: () => functions.getClinics(),
      ...options
    });
  },
  useGetClinicsWithOwner: (
    options?: ClinicsQueryOptions<ClinicListWithOwnerResponse>
  ) => {
    return useQuery({
      queryKey: keys.listWithOwner(),
      queryFn: () => functions.getClinicsWithOwner(),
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
      mutationKey: keys.create,
      mutationFn: functions.createClinic,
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
      mutationKey: keys.update,
      mutationFn: functions.updateClinic,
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
      mutationKey: keys.delete,
      mutationFn: functions.deleteClinic,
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
      mutationKey: keys.switch,
      mutationFn: functions.switchClinic,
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
      queryKey: keys.active,
      queryFn: functions.getActiveClinic,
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
      mutationKey: keys.inviteMember,
      mutationFn: functions.inviteClinicMember,
      onMutate: async (request) => {
        await onMutateInvitationAction(queryClient);

        const optimisticInvitation = {
          id: `temp-${Date.now()}`,
          email: request.email,
          role: request.role,
          status: 'pending',
          expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
          organizationId: request.organizationId ?? '',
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
      mutationKey: keys.cancelInvitation,
      mutationFn: functions.cancelClinicInvitation,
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
      mutationKey: keys.acceptInvitation,
      mutationFn: functions.acceptClinicInvitation,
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
        queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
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
      mutationKey: keys.rejectInvitation,
      mutationFn: functions.rejectClinicInvitation,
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
      queryKey: keys.invitationsList(),
      queryFn: functions.listClinicInvitations,
      ...options
    });
  },
  useGetClinicInvitation: (
    invitationId: string,
    options?: ClinicsQueryOptions<GetClinicInvitationResponse>
  ) => {
    return useQuery({
      queryKey: keys.invitationDetail(invitationId),
      queryFn: () => functions.getClinicInvitation({ id: invitationId }),
      enabled: !!invitationId,
      ...options
    });
  },
  useListUserInvitations: (
    options?: ClinicsQueryOptions<ListUserInvitationsResponse>
  ) => {
    return useQuery({
      queryKey: keys.userInvitations,
      queryFn: functions.listUserInvitations,
      ...options
    });
  },
  useGetActiveClinicMember: (
    options?: ClinicsQueryOptions<GetActiveClinicMemberResponse>
  ) => {
    return useQuery({
      queryKey: keys.activeMember,
      queryFn: functions.getActiveClinicMember,
      ...options
    });
  },
  useGetActiveClinicMemberRole: (
    options?: ClinicsQueryOptions<GetActiveClinicMemberRoleResponse>
  ) => {
    return useQuery({
      queryKey: keys.activeMemberRole,
      queryFn: functions.getActiveClinicMemberRole,
      ...options
    });
  },
  useListClinicMembers: (
    options?: ClinicsQueryOptions<ListClinicMembersResponse>
  ) => {
    return useQuery({
      queryKey: keys.membersList(),
      queryFn: functions.listClinicMembers,
      ...options
    });
  },
  useListClinicStaff: (
    params?: ListClinicStaffParams,
    options?: ClinicsQueryOptions<ListClinicStaffResponse>
  ) => {
    return useQuery({
      queryKey: keys.staffList(params),
      queryFn: () => functions.listClinicStaff(params),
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
      mutationKey: keys.removeMember,
      mutationFn: functions.removeClinicMember,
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
    return useMutation<
      void,
      Error,
      { organizationId: string; memberId: string },
      MemberOptimisticContext
    >({
      mutationKey: keys.deleteStaffMember,
      mutationFn: async ({ organizationId, memberId }) => {
        await functions.deleteStaffMember(organizationId, memberId);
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
      mutationKey: keys.updateMemberRole,
      mutationFn: functions.updateClinicMemberRole,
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
      mutationKey: keys.leave,
      mutationFn: functions.leaveClinic,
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
        queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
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
      mutationKey: keys.checkSlug,
      mutationFn: functions.checkClinicSlug,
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
      mutationKey: keys.hasPermission,
      mutationFn: functions.hasClinicPermission,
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
      mutationKey: keys.inviteByCode,
      mutationFn: functions.inviteByCode,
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
  useGetEligibleOwners: (
    options?: ClinicsQueryOptions<EligibleOwnersResponse>
  ) => {
    return useQuery({
      queryKey: keys.eligibleOwners(),
      queryFn: functions.getEligibleOwners,
      ...options
    });
  },
  useRequestTransferOtp: (
    options?: MutationCallbacks<
      RequestTransferOtpResponse,
      RequestTransferOtpRequest,
      void
    >
  ) => {
    return useMutation({
      mutationKey: keys.requestTransferOtp,
      mutationFn: functions.requestTransferOtp,
      onSuccess: options?.onSuccess,
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  },
  useConfirmTransfer: (
    options?: MutationCallbacks<
      ConfirmTransferResponse,
      ConfirmTransferRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationKey: keys.confirmTransfer,
      mutationFn: functions.confirmTransfer,
      onSuccess: (data, variables, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({
          queryKey: clinicsKeys.activeMemberRole
        });
        queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
        options?.onSuccess?.(data, variables, context);
      },
      onError: options?.onError,
      onSettled: options?.onSettled
    });
  }
};

export const clinics = hooks;
