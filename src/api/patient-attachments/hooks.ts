import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import {
  type PatientAttachmentOptimisticContext,
  onErrorPatientAttachment,
  onMutateCreatePatientAttachment,
  onMutateDeletePatientAttachment,
  onMutateUpdatePatientAttachment,
  onSettledPatientAttachment
} from './cache-utils';
import { patientAttachmentsKeys } from './keys';
import {
  createPatientAttachmentFn,
  deletePatientAttachmentFn,
  getPatientAttachmentFn,
  getPatientAttachmentsFn,
  updatePatientAttachmentFn
} from './requests';
import type {
  CreatePatientAttachmentRequest,
  CreatePatientAttachmentResponse,
  GetPatientAttachmentsQueryParams,
  PatientAttachmentsQueryOptions,
  UpdatePatientAttachmentRequest,
  UpdatePatientAttachmentResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

export const patientAttachments = {
  useGetPatientAttachments: (
    params: GetPatientAttachmentsQueryParams,
    options?: PatientAttachmentsQueryOptions<
      Awaited<ReturnType<typeof getPatientAttachmentsFn>>
    >
  ) => {
    return useQuery({
      queryKey: patientAttachmentsKeys.list(params),
      queryFn: () => getPatientAttachmentsFn(params),
      enabled: !!params.patientId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetPatientAttachment: (
    attachmentId: string,
    options?: PatientAttachmentsQueryOptions<
      Awaited<ReturnType<typeof getPatientAttachmentFn>>
    >
  ) => {
    return useQuery({
      queryKey: patientAttachmentsKeys.detail(attachmentId),
      queryFn: () => getPatientAttachmentFn(attachmentId),
      enabled: !!attachmentId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useCreatePatientAttachment: (
    options?: UseMutationOptions<
      CreatePatientAttachmentResponse,
      Error,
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
      mutationKey: patientAttachmentsKeys.create,
      mutationFn: createPatientAttachmentFn,
      onMutate: async (variables, mutationCtx) => {
        const context = await onMutateCreatePatientAttachment(
          queryClient,
          variables
        );
        await options?.onMutate?.(variables, mutationCtx);
        return context;
      },
      onError: (error, variables, context, mutationCtx) => {
        onErrorPatientAttachment(queryClient, undefined, context);
        options?.onError?.(error, variables, context, mutationCtx);
      },
      onSettled: (data, error, variables, context, mutationCtx) => {
        onSettledPatientAttachment(queryClient, undefined, variables.patientId);
        options?.onSettled?.(data, error, variables, context, mutationCtx);
      },
      onSuccess: (data, variables, context, mutationCtx) => {
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  },

  useUpdatePatientAttachment: (
    options?: UseMutationOptions<
      UpdatePatientAttachmentResponse,
      Error,
      { attachmentId: string; body: UpdatePatientAttachmentRequest; patientId?: string },
      PatientAttachmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    type Variables = {
      attachmentId: string;
      body: UpdatePatientAttachmentRequest;
      patientId?: string;
    };

    return useMutation<
      UpdatePatientAttachmentResponse,
      Error,
      Variables,
      PatientAttachmentOptimisticContext
    >({
      mutationKey: patientAttachmentsKeys.update,
      mutationFn: ({ attachmentId, body }) =>
        updatePatientAttachmentFn(attachmentId, body),
      onMutate: async (variables: Variables, mutationCtx) => {
        const context = await onMutateUpdatePatientAttachment(
          queryClient,
          variables.attachmentId,
          variables.body
        );
        await options?.onMutate?.(variables, mutationCtx);
        return context;
      },
      onError: (error, variables, context, mutationCtx) => {
        onErrorPatientAttachment(queryClient, variables.attachmentId, context);
        options?.onError?.(error, variables, context, mutationCtx);
      },
      onSettled: (data, error, variables, context, mutationCtx) => {
        onSettledPatientAttachment(
          queryClient,
          variables.attachmentId,
          variables.patientId
        );
        options?.onSettled?.(data, error, variables, context, mutationCtx);
      },
      onSuccess: (data, variables, context, mutationCtx) => {
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  },

  useDeletePatientAttachment: (
    options?: UseMutationOptions<
      void,
      Error,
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
      mutationKey: patientAttachmentsKeys.delete,
      mutationFn: async ({ attachmentId }) => {
        await deletePatientAttachmentFn(attachmentId);
      },
      onMutate: async (variables, mutationCtx) => {
        const context = await onMutateDeletePatientAttachment(
          queryClient,
          variables.attachmentId,
          variables.patientId
        );
        await options?.onMutate?.(variables, mutationCtx);
        return context;
      },
      onError: (error, variables, context, mutationCtx) => {
        onErrorPatientAttachment(queryClient, variables.attachmentId, context);
        options?.onError?.(error, variables, context, mutationCtx);
      },
      onSettled: (data, error, variables, context, mutationCtx) => {
        onSettledPatientAttachment(
          queryClient,
          variables.attachmentId,
          variables.patientId
        );
        options?.onSettled?.(data, error, variables, context, mutationCtx);
      },
      onSuccess: (data, variables, context, mutationCtx) => {
        options?.onSuccess?.(data, variables, context, mutationCtx);
      }
    });
  }
};
