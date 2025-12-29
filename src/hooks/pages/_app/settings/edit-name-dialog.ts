import { useEffect } from 'react';

import { authKeys } from '@/api/auth';
import { users } from '@/api/users';
import {
  type EditNameDialogFormSchema,
  formSchema
} from '@/schemas/pages/_app/settings/edit-name-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import { handleApiError } from '@/utils/common/handle-api-error';

export type EditNameDialogHook = ReturnType<typeof useEditNameDialog>;

interface EditNameDialogOptions {
  currentName: string;
  isOpen: boolean;
  onClose: () => void;
}

interface SessionData {
  data: {
    user: {
      id: string;
      name: string;
      email: string;
      image: string | null;
      emailVerified: boolean;
      createdAt: string;
      updatedAt: string;
    };
    session: unknown;
  } | null;
  error: unknown;
}

export function useEditNameDialog(options: EditNameDialogOptions) {
  const queryClient = useQueryClient();

  const form = useForm<EditNameDialogFormSchema>({
    defaultValues: {
      name: options.currentName
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (options.isOpen) {
      form.reset({ name: options.currentName });
    }
  }, [options.isOpen, options.currentName, form]);

  const updateUserMutation = users.useUpdateUser({
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: authKeys.getSession });
      const previousSession = queryClient.getQueryData<SessionData>(
        authKeys.getSession
      );
      if (previousSession?.data?.user && variables?.name) {
        queryClient.setQueryData<SessionData>(authKeys.getSession, {
          ...previousSession,
          data: {
            ...previousSession.data,
            user: {
              ...previousSession.data.user,
              name: variables.name
            }
          }
        });
      }
      return { previousSession };
    },
    onError: (_error, _variables, context) => {
      const ctx = context as { previousSession: SessionData | undefined } | undefined;
      if (ctx?.previousSession) {
        queryClient.setQueryData(authKeys.getSession, ctx.previousSession);
      }
    },
    onSuccess: () => {
      options.onClose();
    }
  });

  const handleClose = () => {
    options.onClose();
    form.reset({ name: options.currentName });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await updateUserMutation.mutateAsync({
        name: values.name
      });
    } catch (error) {
      handleApiError(error);
    }
  });

  return {
    form,
    onSubmit,
    handleClose,
    isSubmitting: updateUserMutation.isPending
  };
}
