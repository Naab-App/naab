import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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
      mutationKey: patientAttachmentsKeys.create,
      mutationFn: createPatientAttachmentFn,
      onMutate: async (variables) => {
        const context = await onMutateCreatePatientAttachment(
          queryClient,
          variables
        );
        await options?.onMutate?.(variables);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorPatientAttachment(queryClient, undefined, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledPatientAttachment(queryClient, undefined, variables.patientId);
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdatePatientAttachment: (
    options?: MutationCallbacks<
      UpdatePatientAttachmentResponse,
      {
        attachmentId: string;
        body: UpdatePatientAttachmentRequest;
        patientId?: string;
      },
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
      onMutate: async (variables: Variables) => {
        const context = await onMutateUpdatePatientAttachment(
          queryClient,
          variables.attachmentId,
          variables.body
        );
        await options?.onMutate?.(variables);
        return context;
      },
      onError: (error, variables, context) => {
        onErrorPatientAttachment(queryClient, variables.attachmentId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledPatientAttachment(
          queryClient,
          variables.attachmentId,
          variables.patientId
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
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
      mutationKey: patientAttachmentsKeys.delete,
      mutationFn: async ({ attachmentId }) => {
        await deletePatientAttachmentFn(attachmentId);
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
        onErrorPatientAttachment(queryClient, variables.attachmentId, context);
        options?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledPatientAttachment(
          queryClient,
          variables.attachmentId,
          variables.patientId
        );
        options?.onSettled?.(data, error, variables, context);
      },
      onSuccess: (data, variables, context) => {
        options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
