import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MutationCallbacks } from '../common/types';
import {
  invalidateTemplateDomain,
  invalidateTemplateLists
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
    return useQuery({
      queryKey: keys.list(filters),
      queryFn: () => functions.getTemplates(filters),
      ...options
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
      onSuccess: (data, variables, context) => {
        invalidateTemplateLists(queryClient);
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: callbacks?.onError,
      onSettled: callbacks?.onSettled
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
      onSuccess: (data, variables, context) => {
        invalidateTemplateDomain(queryClient);
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: callbacks?.onError,
      onSettled: callbacks?.onSettled
    });
  },

  useDeleteTemplate: (
    callbacks?: MutationCallbacks<{ success: true }, string>
  ) => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.delete,
      mutationFn: (templateId: string) =>
        functions.deleteTemplate(templateId),
      onSuccess: (data, variables, context) => {
        invalidateTemplateLists(queryClient);
        callbacks?.onSuccess?.(data, variables, context);
      },
      onError: callbacks?.onError,
      onSettled: callbacks?.onSettled
    });
  }
};
