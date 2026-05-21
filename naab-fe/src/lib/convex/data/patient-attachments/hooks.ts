import { useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import type { MutationCallbacks } from '@/lib/convex/data/mutation-callbacks';
import {
  applyOptimisticPatientAttachmentBulkDelete,
  applyOptimisticPatientAttachmentCreate,
  applyOptimisticPatientAttachmentDelete,
  applyOptimisticPatientAttachmentUpdate,
  invalidatePatientAttachmentConvexQueries,
  removePatientAttachmentsFromCache,
  replaceOptimisticPatientAttachmentCreate,
  syncPatientAttachmentToCache
} from '@/lib/convex/data/patient-attachments/optimistics';
import { queries as patientAttachmentQueries } from '@/lib/convex/data/patient-attachments/queries';
import type {
  BulkDeletePatientAttachmentsRequest,
  BulkDeletePatientAttachmentsResponse,
  CreatePatientAttachmentMutationRequest,
  CreatePatientAttachmentResponse,
  DeletePatientAttachmentResponse,
  GeneratePatientAttachmentUploadUrlRequest,
  GeneratePatientAttachmentUploadUrlResponse,
  GetPatientAttachmentCollectionQueryParams,
  GetPatientAttachmentsQueryParams,
  PatientAttachmentCollectionResponse,
  PatientAttachmentListResponse,
  PatientAttachmentsQueryOptions,
  UpdatePatientAttachmentRequest,
  UpdatePatientAttachmentResponse
} from '@/lib/convex/data/patient-attachments/types';
import {
  useMutation as useConvexMutation,
  useConvexMutationRequest
} from '@/lib/convex/hooks';
import { castConvexArgs } from '@/lib/convex/ids';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAction } from 'convex/react';
import type { FunctionArgs } from 'convex/server';
import { PATIENT_ATTACHMENTS_PAGE_SIZE } from '@/constants/pages/_app/patient-detail';

interface RetainedPatientAttachmentCollection {
  patientId: string;
  data: PatientAttachmentCollectionResponse;
}

function useRetainedPatientAttachmentCollection(options: {
  enabled: boolean;
  isPlaceholderData: boolean;
  isResolving: boolean;
  liveList: PatientAttachmentCollectionResponse | undefined;
  patientId: string;
}): PatientAttachmentCollectionResponse | undefined {
  const retainedRef = useRef<RetainedPatientAttachmentCollection | undefined>(
    undefined
  );

  if (!options.enabled || !options.patientId) {
    retainedRef.current = undefined;

    return undefined;
  }

  const isPreviousPatientPlaceholder =
    options.isPlaceholderData &&
    retainedRef.current !== undefined &&
    retainedRef.current.patientId !== options.patientId;

  if (options.liveList !== undefined && !isPreviousPatientPlaceholder) {
    retainedRef.current = {
      patientId: options.patientId,
      data: options.liveList
    };

    return options.liveList;
  }

  if (
    options.isResolving &&
    retainedRef.current?.patientId === options.patientId
  ) {
    return retainedRef.current.data;
  }

  return undefined;
}

function toInfinitePatientAttachmentsData(
  liveList: PatientAttachmentCollectionResponse
) {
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
}

export const hooks = {
  useGetPatientAttachments: (
    params: GetPatientAttachmentsQueryParams,
    options?: PatientAttachmentsQueryOptions
  ) => {
    const isEnabled = !!params.patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientAttachmentQueries.page(params, isEnabled)
    });

    return {
      ...query,
      isLoading: isEnabled && query.isLoading,
      isPending: isEnabled && query.isPending
    };
  },

  useInfinitePatientAttachments: (
    params: GetPatientAttachmentCollectionQueryParams,
    options?: PatientAttachmentsQueryOptions
  ) => {
    const isEnabled = !!params.patientId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientAttachmentQueries.list(params, isEnabled),
      enabled: isEnabled,
      placeholderData: undefined
    });
    const liveList = useRetainedPatientAttachmentCollection({
      enabled: isEnabled,
      isPlaceholderData: query.isPlaceholderData,
      isResolving: query.isLoading || query.isFetching,
      liveList: query.data,
      patientId: params.patientId
    });
    const data = useMemo(() => {
      if (liveList === undefined) {
        return undefined;
      }

      return toInfinitePatientAttachmentsData(liveList);
    }, [liveList]);
    const isShowingRetainedData =
      liveList !== undefined && liveList !== query.data;

    return {
      ...query,
      data,
      isLoading: isEnabled && query.isLoading && !isShowingRetainedData,
      isPending: isEnabled && query.isPending && !isShowingRetainedData,
      fetchNextPage: async () => {},
      hasNextPage: false,
      isLoadingNextPage: false
    };
  },

  useGetPatientAttachment: (
    attachmentId: string,
    options?: PatientAttachmentsQueryOptions
  ) => {
    const isEnabled = !!attachmentId && (options?.enabled ?? true);
    const query = useQuery({
      ...patientAttachmentQueries.detail(attachmentId, isEnabled)
    });

    return {
      ...query,
      isLoading: isEnabled && query.isLoading,
      isPending: isEnabled && query.isPending
    };
  },

  useGeneratePatientAttachmentUploadUrl: (
    options?: MutationCallbacks<
      GeneratePatientAttachmentUploadUrlResponse,
      GeneratePatientAttachmentUploadUrlRequest,
      void
    >
  ) => {
    const generateUploadUrl = useAction(
      convexApi.patientAttachments.generateUploadUrl
    );

    return useConvexMutationRequest({
      mutation: (body: GeneratePatientAttachmentUploadUrlRequest) =>
        generateUploadUrl(
          castConvexArgs<
            FunctionArgs<typeof convexApi.patientAttachments.generateUploadUrl>
          >(body)
        ),
      ...options
    });
  },

  useCreatePatientAttachment: (
    options?: MutationCallbacks<
      CreatePatientAttachmentResponse,
      CreatePatientAttachmentMutationRequest,
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const confirmUpload = useAction(convexApi.patientAttachments.confirmUpload);

    return useConvexMutationRequest({
      mutation: async (variables: CreatePatientAttachmentMutationRequest) => {
        const { optimistic, ...body } = variables;
        const optimisticAttachment = applyOptimisticPatientAttachmentCreate(
          queryClient,
          body,
          optimistic
        );

        try {
          const attachment = await confirmUpload(
            castConvexArgs<
              FunctionArgs<typeof convexApi.patientAttachments.confirmUpload>
            >(body)
          );
          replaceOptimisticPatientAttachmentCreate(
            queryClient,
            optimisticAttachment,
            attachment
          );

          return attachment;
        } catch (error) {
          optimisticAttachment.rollback();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncPatientAttachmentToCache(queryClient, data, {
          insertMissing: true
        });
        void invalidatePatientAttachmentConvexQueries(queryClient);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useUpdatePatientAttachment: (
    options?: MutationCallbacks<
      UpdatePatientAttachmentResponse,
      {
        attachmentId: string;
        body: UpdatePatientAttachmentRequest;
      },
      void
    >
  ) => {
    const queryClient = useQueryClient();
    const updateAttachment = useConvexMutation(
      convexApi.patientAttachments.update
    );

    return useConvexMutationRequest({
      mutation: async ({ attachmentId, body }) => {
        const rollbackOptimisticUpdate = applyOptimisticPatientAttachmentUpdate(
          queryClient,
          attachmentId,
          body
        );

        try {
          return await updateAttachment({
            attachmentId,
            ...body
          });
        } catch (error) {
          rollbackOptimisticUpdate?.();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        syncPatientAttachmentToCache(queryClient, data);
        await options?.onSuccess?.(data, variables, context);
      }
    });
  },

  useDeletePatientAttachment: (
    options?: MutationCallbacks<DeletePatientAttachmentResponse, string, void>
  ) => {
    const queryClient = useQueryClient();
    const deleteAttachment = useConvexMutation(
      convexApi.patientAttachments.remove
    );

    return useConvexMutationRequest({
      mutation: async (attachmentId: string) => {
        const optimisticDelete = applyOptimisticPatientAttachmentDelete(
          queryClient,
          attachmentId
        );

        try {
          return await deleteAttachment({ attachmentId });
        } catch (error) {
          optimisticDelete.rollback();
          throw error;
        }
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        await options?.onSuccess?.(data, variables, context);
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
    const deleteAttachment = useConvexMutation(
      convexApi.patientAttachments.remove
    );

    return useConvexMutationRequest({
      mutation: async (body: BulkDeletePatientAttachmentsRequest) => {
        const optimisticDelete = applyOptimisticPatientAttachmentBulkDelete(
          queryClient,
          body.attachmentIds
        );
        const results = await Promise.allSettled(
          body.attachmentIds.map((attachmentId) =>
            deleteAttachment({ attachmentId })
          )
        );
        const deletedAttachmentIds = results.flatMap((result, index) =>
          result.status === 'fulfilled' ? [body.attachmentIds[index]!] : []
        );
        const failedAttachmentIds = results.flatMap((result, index) =>
          result.status === 'rejected' ? [body.attachmentIds[index]!] : []
        );
        const succeededCount = deletedAttachmentIds.length;
        const failedCount = failedAttachmentIds.length;

        if (failedCount > 0) {
          optimisticDelete.rollback();
          if (succeededCount > 0) {
            removePatientAttachmentsFromCache(
              queryClient,
              deletedAttachmentIds
            );
          }
          void invalidatePatientAttachmentConvexQueries(queryClient);
        }

        return {
          deletedAttachmentIds,
          failedAttachmentIds,
          succeededCount,
          failedCount
        };
      },
      ...options,
      onSuccess: async (data, variables, context) => {
        if (data.succeededCount > 0) {
          removePatientAttachmentsFromCache(
            queryClient,
            data.deletedAttachmentIds
          );
          void invalidatePatientAttachmentConvexQueries(queryClient);
        }
        await options?.onSuccess?.(data, variables, context);
      }
    });
  }
};
