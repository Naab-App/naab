import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { auth } from '../auth/index';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
  type ClinicOptimisticContext,
  type CurrencyConversionOptimisticContext,
  type InvitationOptimisticContext,
  type MemberOptimisticContext,
  type StaffOptimisticContext,
  clearInviteIntendedRole,
  onErrorClinic,
  onErrorCurrencyConversion,
  onErrorInvitation,
  onErrorInviteStaff,
  onErrorMember,
  onMutateCancelInvitation,
  onMutateClinicAction,
  onMutateCreateCurrencyConversion,
  onMutateDeleteStaffMember,
  onMutateInvitationAction,
  onMutateInviteStaffAction,
  onMutateMemberAction,
  onMutateRemoveClinicMember,
  onMutateUpdateClinic,
  onMutateUpdateMemberRole,
  onSettledAcceptClinicInvitation,
  onSettledCancelStaffInvitation,
  onSettledClinic,
  onSettledConfirmTransfer,
  onSettledDeleteStaffMember,
  onSettledInvitation,
  onSettledLeaveClinic,
  onSettledMember,
  onSuccessCurrencyConversion,
  patchInvitationRole,
  persistInviteIntendedRole,
  removeClinicMemberFromCaches,
  setClinicMemberRole,
  setInviteIntendedRole,
  setInvitedStaffIdFromResponse
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  AcceptClinicInvitationRequest,
  AcceptClinicInvitationResponse,
  CancelClinicInvitationRequest,
  CancelClinicInvitationResponse,
  CheckClinicSlugRequest,
  CheckClinicSlugResponse,
  ClinicListWithOwnerResponse,
  ClinicsQueryOptions,
  ConfirmTransferRequest,
  ConfirmTransferResponse,
  CreateClinicRequest,
  CreateClinicResponse,
  CreateCurrencyConversionRequest,
  CurrencyConversionBatchResponse,
  DeleteClinicResponse,
  EligibleOwnersResponse,
  GetActiveClinicMemberResponse,
  GetActiveClinicMemberRoleResponse,
  GetActiveClinicResponse,
  GetActiveCurrencyConversionResponse,
  GetClinicInvitationResponse,
  HasClinicPermissionRequest,
  HasClinicPermissionResponse,
  InviteByCodeRequest,
  InviteByCodeResponse,
  InviteClinicMemberResponse,
  InviteClinicMemberVariables,
  LeaveClinicRequest,
  LeaveClinicResponse,
  ListClinicInvitationsResponse,
  ListClinicMembersResponse,
  ListClinicStaffParams,
  ListClinicStaffResponse,
  ListUserInvitationsResponse,
  RejectClinicInvitationRequest,
  RejectClinicInvitationResponse,
  RemoveClinicMemberRequest,
  RemoveClinicMemberResponse,
  RequestTransferOtpRequest,
  RequestTransferOtpResponse,
  SwitchClinicRequest,
  SwitchClinicResponse,
  UpdateClinicMemberRoleRequest,
  UpdateClinicMemberRoleResponse,
  UpdateClinicRequest,
  UpdateClinicResponse
} from './types';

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
        queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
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
        const context = await onMutateUpdateClinic(queryClient, updates);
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
        queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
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
        queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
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
  useGetActiveCurrencyConversion: (
    options?: ClinicsQueryOptions<GetActiveCurrencyConversionResponse>
  ) => {
    return useQuery({
      queryKey: keys.activeCurrencyConversion,
      queryFn: functions.getActiveCurrencyConversion,
      ...options
    });
  },
  useGetCurrencyConversion: (
    conversionId: string,
    options?: ClinicsQueryOptions<CurrencyConversionBatchResponse>
  ) => {
    return useQuery({
      queryKey: keys.currencyConversionDetail(conversionId),
      queryFn: () => functions.getCurrencyConversion(conversionId),
      enabled: !!conversionId,
      ...options
    });
  },
  useInviteClinicMember: (
    options?: MutationCallbacks<
      InviteClinicMemberResponse,
      InviteClinicMemberVariables,
      StaffOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.inviteMember,
      mutationFn: (variables: InviteClinicMemberVariables) => {
        const { intendedRole: _, ...request } = variables;

        return functions.inviteClinicMember(request);
      },
      onMutate: async (request) => {
        await onMutateInvitationAction(queryClient);
        setInviteIntendedRole(request.email, request.intendedRole);

        const optimisticInvitation = {
          id: `temp-${Date.now()}`,
          email: request.email,
          role: request.intendedRole,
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
        persistInviteIntendedRole(data.id, variables.intendedRole);

        if (context?.tempInvitationId) {
          setInvitedStaffIdFromResponse(
            queryClient,
            context.tempInvitationId,
            data.id
          );
        }

        patchInvitationRole(queryClient, data.id, variables.intendedRole);
        clearInviteIntendedRole({ email: variables.email });
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        clearInviteIntendedRole({ email: variables.email });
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
        const context = await onMutateCancelInvitation(
          queryClient,
          request.invitationId
        );
        await options?.onMutate?.(request);

        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledCancelStaffInvitation(queryClient);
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
        onSettledAcceptClinicInvitation(queryClient);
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
    const queryClient = useQueryClient();
    const { placeholderData, ...queryOptions } = options ?? {};

    return useQuery({
      queryKey: keys.staffList(params),
      queryFn: () => functions.listClinicStaff(params),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        keys.staff(),
        placeholderData
      ),
      ...queryOptions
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
        const context = await onMutateRemoveClinicMember(
          queryClient,
          request.memberIdOrEmail
        );
        await options?.onMutate?.(request);

        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledMember(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        removeClinicMemberFromCaches(queryClient, data.member.id);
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
        const context = await onMutateDeleteStaffMember(
          queryClient,
          variables.memberId
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledDeleteStaffMember(queryClient);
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
        const context = await onMutateUpdateMemberRole(
          queryClient,
          request.memberId,
          request.role
        );
        await options?.onMutate?.(request);

        return context;
      },
      onSettled: (data, error, variables, context) => {
        onSettledMember(queryClient);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setClinicMemberRole(queryClient, data.member.id, data.member.role);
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
        onSettledLeaveClinic(queryClient);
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
        persistInviteIntendedRole(data.id, variables.role);
        patchInvitationRole(queryClient, data.id, variables.role);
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
        options?.onSuccess?.(data, variables, context);
      },
      onError: options?.onError,
      onSettled: (data, error, variables, context) => {
        onSettledConfirmTransfer(queryClient);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },
  useCreateCurrencyConversion: (
    options?: MutationCallbacks<
      CurrencyConversionBatchResponse,
      CreateCurrencyConversionRequest,
      CurrencyConversionOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.createCurrencyConversion,
      mutationFn: functions.createCurrencyConversion,
      onMutate: async (variables) => {
        const context = await onMutateCreateCurrencyConversion(
          queryClient,
          variables
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onSuccess: (data, variables, context) => {
        onSuccessCurrencyConversion(queryClient, data, context);
        queryClient.invalidateQueries({
          queryKey: keys.activeCurrencyConversion
        });
        options?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorCurrencyConversion(queryClient, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, context);
      }
    });
  }
};

export const clinics = hooks;
