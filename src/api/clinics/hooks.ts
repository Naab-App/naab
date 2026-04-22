import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { auth } from '../auth/index';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
  type ClinicOptimisticContext,
  type CurrencyConversionOptimisticContext,
  type InvitationOptimisticContext,
  onErrorClinic,
  onErrorCurrencyConversion,
  onErrorInvitation,
  onMutateCancelInvitation,
  onMutateClinicAction,
  onMutateCreateCurrencyConversion,
  onMutateInvitationAction,
  onMutateMemberAction,
  onMutateUpdateClinic,
  onSettledCancelStaffInvitation,
  onSettledClinic,
  onSettledConfirmTransfer,
  onSettledInvitation,
  onSettledLeaveClinic,
  onSuccessCurrencyConversion,
  patchInvitationRole,
  persistInviteIntendedRole
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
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
  HasClinicPermissionRequest,
  HasClinicPermissionResponse,
  InviteByCodeRequest,
  InviteByCodeResponse,
  LeaveClinicRequest,
  LeaveClinicResponse,
  ListClinicInvitationsResponse,
  ListClinicStaffParams,
  ListClinicStaffResponse,
  ListUserInvitationsResponse,
  RequestTransferOtpRequest,
  RequestTransferOtpResponse,
  SwitchClinicRequest,
  SwitchClinicResponse,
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
  useListClinicInvitations: (
    options?: ClinicsQueryOptions<ListClinicInvitationsResponse>
  ) => {
    return useQuery({
      queryKey: keys.invitationsList(),
      queryFn: functions.listClinicInvitations,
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
