import { useMutation, useQuery, useQueryClient } from '@/lib/react-query-compat';
import { auth } from '../auth/index';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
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
  TransferClinicOwnershipRequest,
  TransferClinicOwnershipResponse,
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
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: functions.createClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledClinic(queryClient);
        void queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },
  useUpdateClinic: (
    options?: MutationCallbacks<
      UpdateClinicResponse,
      UpdateClinicRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: functions.updateClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },
  useDeleteClinic: (
    options?: MutationCallbacks<DeleteClinicResponse, string, void>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: functions.deleteClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledClinic(queryClient);
        void queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      }
    });
  },
  useSwitchClinic: (
    options?: MutationCallbacks<
      SwitchClinicResponse,
      SwitchClinicRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.switch,
      mutationFn: functions.switchClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledClinic(queryClient);
        void queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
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
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.cancelInvitation,
      mutationFn: functions.cancelClinicInvitation,
      onSettled: (data, error, variables) => {
        onSettledCancelStaffInvitation(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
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
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.leave,
      mutationFn: functions.leaveClinic,
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledLeaveClinic(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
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
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.inviteByCode,
      mutationFn: functions.inviteByCode,
      onSettled: (data, error, variables) => {
        onSettledInvitation(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        persistInviteIntendedRole(data.id, variables.role);
        patchInvitationRole(queryClient, data.id, variables.role);
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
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
  useTransferClinicOwnership: (
    options?: MutationCallbacks<
      TransferClinicOwnershipResponse,
      TransferClinicOwnershipRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.transferClinicOwnership,
      mutationFn: functions.transferClinicOwnership,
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
      void
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.createCurrencyConversion,
      mutationFn: functions.createCurrencyConversion,
      onSuccess: (data, variables) => {
        onSuccessCurrencyConversion(queryClient, data);
        void queryClient.invalidateQueries({
          queryKey: keys.activeCurrencyConversion
        });
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        void queryClient.invalidateQueries({
          queryKey: keys.activeCurrencyConversion
        });
        options?.onError?.(error, variables, undefined);
      },
      onSettled: (data, error, variables) => {
        onSettledClinic(queryClient);
        options?.onSettled?.(data, error, variables, undefined);
      }
    });
  }
};

export const clinics = hooks;
