import {
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { authKeys } from '../auth';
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

export const clinics = {
  useGetClinics: (
    options?: UseQueryOptions<Awaited<ReturnType<typeof getClinicsFn>>, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.list(),
      queryFn: () => getClinicsFn(),
      ...options
    });
  },
  useCreateClinic: (
    options?: UseMutationOptions<
      CreateClinicResponse,
      Error,
      CreateClinicRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.create,
      mutationFn: createClinicFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },
  useUpdateClinic: (
    options?: UseMutationOptions<
      UpdateClinicResponse,
      Error,
      UpdateClinicRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.update,
      mutationFn: updateClinicFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },
  useDeleteClinic: (
    options?: UseMutationOptions<DeleteClinicResponse, Error, string>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.delete,
      mutationFn: deleteClinicFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },
  useSwitchClinic: (
    options?: UseMutationOptions<
      SwitchClinicResponse,
      Error,
      SwitchClinicRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.switch,
      mutationFn: switchClinicFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },
  useGetActiveClinic: (
    options?: UseQueryOptions<GetActiveClinicResponse, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.active,
      queryFn: getActiveClinicFn,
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
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.invitationsList() });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.userInvitations });
        options?.onSuccess?.(data, variables, onMutateResult, context);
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
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.invitationsList() });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.userInvitations });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useAcceptClinicInvitation: (
    options?: UseMutationOptions<
      AcceptClinicInvitationResponse,
      Error,
      AcceptClinicInvitationRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.acceptInvitation,
      mutationFn: acceptClinicInvitationFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.invitationsList() });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.userInvitations });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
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
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.invitationsList() });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.userInvitations });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useListClinicInvitations: (
    options?: UseQueryOptions<ListClinicInvitationsResponse, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.invitationsList(),
      queryFn: listClinicInvitationsFn,
      ...options
    });
  },

  useGetClinicInvitation: (
    invitationId: string,
    options?: UseQueryOptions<GetClinicInvitationResponse, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.invitationDetail(invitationId),
      queryFn: () => getClinicInvitationFn({ id: invitationId }),
      enabled: !!invitationId,
      ...options
    });
  },

  useListUserInvitations: (
    options?: UseQueryOptions<ListUserInvitationsResponse, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.userInvitations,
      queryFn: listUserInvitationsFn,
      ...options
    });
  },

  // --- Members ---

  useGetActiveClinicMember: (
    options?: UseQueryOptions<GetActiveClinicMemberResponse, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.activeMember,
      queryFn: getActiveClinicMemberFn,
      ...options
    });
  },

  useGetActiveClinicMemberRole: (
    options?: UseQueryOptions<GetActiveClinicMemberRoleResponse, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.activeMemberRole,
      queryFn: getActiveClinicMemberRoleFn,
      ...options
    });
  },

  useListClinicMembers: (
    options?: UseQueryOptions<ListClinicMembersResponse, Error>
  ) => {
    return useQuery({
      queryKey: clinicsKeys.membersList(),
      queryFn: listClinicMembersFn,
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
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMember });
        options?.onSuccess?.(data, variables, onMutateResult, context);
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
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMember });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMemberRole });
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useLeaveClinic: (
    options?: UseMutationOptions<LeaveClinicResponse, Error, LeaveClinicRequest>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: clinicsKeys.leave,
      mutationFn: leaveClinicFn,
      ...options,
      onSuccess: (data, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
        queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
        queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        options?.onSuccess?.(data, variables, onMutateResult, context);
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
