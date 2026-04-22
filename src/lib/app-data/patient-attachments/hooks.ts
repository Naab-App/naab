import { useMutation, useQueryClient } from '@/lib/react-query-compat';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useMemo } from 'react';
import { useQuery as useConvexQuery } from 'convex/react';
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
  PatientAttachmentListResponse,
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

function resolveAttachmentsEnabled(
  convexAuthedQuerySkip: boolean,
  enabled: unknown
) {
  return enabled === false ? false : !convexAuthedQuerySkip;
}

export const hooks = {
  useGetPatientAttachments: (
    params: GetPatientAttachmentsQueryParams,
    options?: { enabled?: boolean }
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const isEnabled =
      !!params.patientId &&
      resolveAttachmentsEnabled(convexAuthedQuerySkip, options?.enabled);
    const data = useConvexQuery(
      convexApi.patientAttachments.listPageForPatient,
      isEnabled
        ? {
            patientId: params.patientId,
            page: params.page,
            limit: params.limit
          }
        : 'skip'
    );
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      isLoading,
      isPending: isLoading,
      isFetching: isLoading,
      isError: false,
      error: null
    };
  },

  useInfinitePatientAttachments: (
    params: { patientId: string },
    options?: { enabled?: boolean }
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const isEnabled =
      !!params.patientId &&
      resolveAttachmentsEnabled(convexAuthedQuerySkip, options?.enabled);
    const liveList = useConvexQuery(
      convexApi.patientAttachments.listForPatient,
      isEnabled ? { patientId: params.patientId } : 'skip'
    );

    const data = useMemo(() => {
      if (liveList === undefined) {
        return undefined;
      }

      const page: PatientAttachmentListResponse = {
        data: liveList,
        meta: {
          total: liveList.length,
          page: 1,
          limit: PATIENT_ATTACHMENTS_PAGE_SIZE,
          totalPages: 1,
          hasNextPage: false,
          hasPrevPage: false
        }
      };

      return {
        pages: [page],
        pageParams: [1]
      };
    }, [liveList]);

    const isPending =
      isEnabled && (convexAuthedQuerySkip || liveList === undefined);

    return {
      data,
      isPending,
      fetchNextPage: async () => {},
      hasNextPage: false,
      isFetchingNextPage: false
    };
  },

  useGetPatientAttachment: (
    attachmentId: string,
    options?: { enabled?: boolean }
  ) => {
    const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
    const isEnabled =
      !!attachmentId &&
      resolveAttachmentsEnabled(convexAuthedQuerySkip, options?.enabled);
    const data = useConvexQuery(
      convexApi.patientAttachments.get,
      isEnabled ? { attachmentId } : 'skip'
    );
    const isLoading =
      isEnabled && (convexAuthedQuerySkip || data === undefined);

    return {
      data,
      isLoading,
      isPending: isLoading,
      isFetching: isLoading,
      isError: false,
      error: null
    };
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
