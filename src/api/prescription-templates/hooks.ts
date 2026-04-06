import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { createCachedListPlaceholderData } from '../common/query-placeholders';
import type { MutationCallbacks } from '../common/types';
import {
  onErrorTemplate,
  onMutateCreateTemplate,
  onMutateDeleteTemplate,
  onMutateUpdateTemplate,
  onSettledTemplate,
  setCreatedTemplateFromResponse
} from './cache-utils';
import { keys } from './keys';
import { functions } from './requests';
import type {
  CreatePrescriptionTemplateRequest,
  PrescriptionTemplateListFilters,
  PrescriptionTemplateQueryOptions,
  PrescriptionTemplateResponse,
  UpdatePrescriptionTemplateRequest
} from './types';

interface UpdateTemplateVariables {
  templateId: string;
  body: UpdatePrescriptionTemplateRequest;
}

export const hooks = {
  useGetTemplates: (
    filters: PrescriptionTemplateListFilters,
    options?: PrescriptionTemplateQueryOptions<
      Awaited<ReturnType<typeof functions.getTemplates>>
    >
  ) => {
    const queryClient = useQueryClient();
    const { placeholderData, ...queryOptions } = options ?? {};

    return useQuery({
      queryKey: keys.list(filters),
      queryFn: () => functions.getTemplates(filters),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      placeholderData: createCachedListPlaceholderData(
        queryClient,
        keys.lists(),
        placeholderData
      ),
      ...queryOptions
    });
  },

  useGetTemplate: (
    templateId: string,
    options?: PrescriptionTemplateQueryOptions<
      Awaited<ReturnType<typeof functions.getTemplate>>
    >
  ) => {
    return useQuery({
      queryKey: keys.detail(templateId),
      queryFn: () => functions.getTemplate(templateId),
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT,
      enabled: !!templateId,
      ...options
    });
  },

  useCreateTemplate: (
    callbacks?: MutationCallbacks<
      PrescriptionTemplateResponse,
      CreatePrescriptionTemplateRequest
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create,
      mutationFn: (body: CreatePrescriptionTemplateRequest) =>
        functions.createTemplate(body),
      onMutate: (variables) => onMutateCreateTemplate(queryClient, variables),
      onSuccess: (data, variables, context) => {
        if (context?.tempId && setCreatedTemplateFromResponse) {
          setCreatedTemplateFromResponse(queryClient, context.tempId, data);
        }
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorTemplate(queryClient, undefined, context);
        callbacks?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledTemplate(queryClient);
        callbacks?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useUpdateTemplate: (
    callbacks?: MutationCallbacks<
      PrescriptionTemplateResponse,
      UpdateTemplateVariables
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.update,
      mutationFn: ({ templateId, body }: UpdateTemplateVariables) =>
        functions.updateTemplate(templateId, body),
      onMutate: ({ templateId, body }) =>
        onMutateUpdateTemplate(queryClient, templateId, body),
      onSuccess: (data, variables, context) => {
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: (error, variables, context) => {
        onErrorTemplate(queryClient, variables.templateId, context);
        callbacks?.onError?.(error, variables, context);
      },
      onSettled: (data, error, variables, context) => {
        onSettledTemplate(queryClient, variables.templateId);
        callbacks?.onSettled?.(data, error, variables, context);
      }
    });
  },

  useDeleteTemplate: (
    callbacks?: MutationCallbacks<{ success: true }, string>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: (templateId: string) => functions.deleteTemplate(templateId),
      onMutate: (templateId) => onMutateDeleteTemplate(queryClient, templateId),
      onSuccess: (data, variables, context) => {
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: (error, templateId, context) => {
        onErrorTemplate(queryClient, templateId, context);
        callbacks?.onError?.(error, templateId, context);
      },
      onSettled: (data, error, templateId, context) => {
        onSettledTemplate(queryClient, templateId);
        callbacks?.onSettled?.(data, error, templateId, context);
      }
    });
  }
};
