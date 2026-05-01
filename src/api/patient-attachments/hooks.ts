import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import type {
  IdBodyMutationVariables,
  MutationCallbacks
} from '../common/types';
import {
  type PatientAttachmentOptimisticContext,
  onErrorPatientAttachment,
  onMutateCreatePatientAttachment,
  onMutateDeletePatientAttachment,
  onMutateUpdatePatientAttachment,
  setCreatedPatientAttachmentFromResponse,
  setPatientAttachmentFromResponse
} from './cache-utils';
import { keys } from './keys';
import { queryOptions } from './query-options';
import { functions } from './requests';
import type {
  BulkDeletePatientAttachmentsRequest,
  BulkDeletePatientAttachmentsResponse,
  CreatePatientAttachmentRequest,
  CreatePatientAttachmentResponse,
  GetPatientAttachmentsQueryParams,
  PatientAttachmentsQueryOptions,
  UpdatePatientAttachmentRequest,
  UpdatePatientAttachmentResponse
} from './types';

type UpdatePatientAttachmentVariables = IdBodyMutationVariables<
  'attachmentId',
  UpdatePatientAttachmentRequest,
  { patientId?: string }
>;

export const hooks = {
  useGetPatientAttachments: (
    params: GetPatientAttachmentsQueryParams,
    options?: PatientAttachmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getPatientAttachments>>
    >
  ) => {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatientAttachments(params),
      enabled: !!params.patientId,
      ...options
    });
  },

  useInfinitePatientAttachments: (
    params: { patientId: string },
    options?: { enabled?: boolean }
  ) => {
    return useInfiniteQuery({
      ...queryOptions.infiniteList({ patientId: params.patientId }),
      enabled: !!params.patientId && (options?.enabled ?? true)
    });
  },

  useGetPatientAttachment: (
    attachmentId: string,
    options?: PatientAttachmentsQueryOptions<
      Awaited<ReturnType<typeof functions.getPatientAttachment>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(attachmentId),
      queryFn: () => functions.getPatientAttachment(attachmentId),
      enabled: !!attachmentId,
      ...options
    });
  },

  useCreatePatientAttachment: (
    options?: MutationCallbacks<
      CreatePatientAttachmentResponse,
      CreatePatientAttachmentRequest,
      PatientAttachmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreatePatientAttachmentResponse,
      Error,
      CreatePatientAttachmentRequest,
      PatientAttachmentOptimisticContext
    >({
      mutationKey: keys.create,
      mutationFn: functions.createPatientAttachment,
      onMutate: async (variables) => {
        const context = await onMutateCreatePatientAttachment(
          queryClient,
          variables
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        if (context) {
          onErrorPatientAttachment(queryClient, undefined, context);
        }
        options?.onError?.(error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        if (context?.tempId) {
          setCreatedPatientAttachmentFromResponse(
            queryClient,
            context.tempId,
            data
          );
        }
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdatePatientAttachment: (
    options?: MutationCallbacks<
      UpdatePatientAttachmentResponse,
      UpdatePatientAttachmentVariables,
      PatientAttachmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UpdatePatientAttachmentResponse,
      Error,
      UpdatePatientAttachmentVariables,
      PatientAttachmentOptimisticContext
    >({
      mutationKey: keys.update,
      mutationFn: ({ attachmentId, body }) =>
        functions.updatePatientAttachment(attachmentId, body),
      onMutate: async (variables) => {
        const context = await onMutateUpdatePatientAttachment(
          queryClient,
          variables.attachmentId,
          variables.body
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        if (context) {
          onErrorPatientAttachment(
            queryClient,
            variables.attachmentId,
            context
          );
        }
        options?.onError?.(error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        setPatientAttachmentFromResponse(
          queryClient,
          variables.attachmentId,
          data
        );
        options?.onSuccess?.(data, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeletePatientAttachment: (
    options?: MutationCallbacks<
      void,
      { attachmentId: string; patientId: string },
      PatientAttachmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      { attachmentId: string; patientId: string },
      PatientAttachmentOptimisticContext
    >({
      mutationKey: keys.delete,
      mutationFn: async ({ attachmentId }) => {
        await functions.deletePatientAttachment(attachmentId);
      },
      onMutate: async (variables) => {
        const context = await onMutateDeletePatientAttachment(
          queryClient,
          variables.attachmentId,
          variables.patientId
        );
        await options?.onMutate?.(variables);

        return context;
      },
      onError: (error, variables, context) => {
        if (context) {
          onErrorPatientAttachment(
            queryClient,
            variables.attachmentId,
            context
          );
        }
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useBulkDeletePatientAttachments: (
    options?: MutationCallbacks<
      BulkDeletePatientAttachmentsResponse,
      BulkDeletePatientAttachmentsRequest,
      undefined
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      BulkDeletePatientAttachmentsResponse,
      Error,
      BulkDeletePatientAttachmentsRequest,
      undefined
    >({
      mutationKey: keys.bulkDelete,
      mutationFn: functions.bulkDeletePatientAttachments,
      onSettled: (data, error, variables) => {
        void queryClient.invalidateQueries({ queryKey: keys.all });
        if (variables) {
          void queryClient.invalidateQueries({
            queryKey: keys.byPatient(variables.patientId)
          });
        }
        options?.onSettled?.(data, error, variables, undefined);
      },
      onSuccess: (data, variables) => {
        options?.onSuccess?.(data, variables, undefined);
      },
      onError: (error, variables) => {
        options?.onError?.(error, variables, undefined);
      }
    });
  }
};

export const patientAttachments = hooks;
