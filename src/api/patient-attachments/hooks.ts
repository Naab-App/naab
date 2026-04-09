import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import {
  type PatientAttachmentOptimisticContext,
  onErrorPatientAttachment,
  onMutateCreatePatientAttachment,
  onMutateDeletePatientAttachment,
  onMutateUpdatePatientAttachment,
  setCreatedPatientAttachmentFromResponse,
  setPatientAttachmentFromResponse
} from './cache-utils';
import { PATIENT_ATTACHMENTS_PAGE_SIZE } from './constants';
import { keys } from './keys';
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
    const limit = PATIENT_ATTACHMENTS_PAGE_SIZE;

    return useInfiniteQuery({
      queryKey: keys.infiniteList({ patientId: params.patientId, limit }),
      queryFn: ({ pageParam }) =>
        functions.getPatientAttachments({
          patientId: params.patientId,
          page: pageParam,
          limit
        }),
      initialPageParam: 1,
      getNextPageParam: (lastPage) =>
        lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined,
      enabled: !!params.patientId && (options?.enabled ?? true),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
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
      {
        attachmentId: string;
        body: UpdatePatientAttachmentRequest;
        patientId?: string;
      },
      PatientAttachmentOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();
    interface Variables {
      attachmentId: string;
      body: UpdatePatientAttachmentRequest;
      patientId?: string;
    }

    return useMutation<
      UpdatePatientAttachmentResponse,
      Error,
      Variables,
      PatientAttachmentOptimisticContext
    >({
      mutationKey: keys.update,
      mutationFn: ({ attachmentId, body }) =>
        functions.updatePatientAttachment(attachmentId, body),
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
