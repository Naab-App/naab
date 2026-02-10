import { useEffect, useMemo, useRef } from 'react';

import { useForm } from '@tanstack/react-form';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { useBreakpoint } from '@/hooks/common';
import {
  createEditNameFormSchema,
  type EditNameDialogFormSchema
} from '@/schemas/pages/_app/settings/edit-name-dialog';
import { handleFormApiError } from '@/utils/common/handle-api-error';

export type EditNameDialogHook = ReturnType<typeof useEditNameDialog>;

interface EditNameDialogOptions {
  currentName: string;
  isOpen: boolean;
  onClose: () => void;
}

export function useEditNameDialog(options: EditNameDialogOptions) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const formSchema = useMemo(() => createEditNameFormSchema(t), [t]);

  const form = useForm({
    defaultValues: {
      name: options.currentName
    } as EditNameDialogFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      try {
        await updateUserMutation.mutateAsync({
          name: value.name
        });
      } catch (error) {
        return handleFormApiError(error);
      }
    }
  });

  useEffect(() => {
    if (options.isOpen) {
      form.update({
        defaultValues: { name: options.currentName } as EditNameDialogFormSchema
      });
      form.reset();
    }
  }, [options.isOpen, options.currentName, form]);

  useEffect(() => {
    if (!options.isOpen || !shouldAutoFocus) {
      return;
    }
    const input = nameInputRef.current;
    if (!input) {
      return;
    }
    const valueLength = input.value.length;
    input.focus();
    input.setSelectionRange(valueLength, valueLength);
  }, [options.isOpen, shouldAutoFocus]);

  const updateUserMutation = api.users.hooks.useUpdateUser({
    onSuccess: () => {
      options.onClose();
    }
  });

  const handleClose = () => {
    options.onClose();
    setTimeout(() => {
      form.update({
        defaultValues: { name: options.currentName } as EditNameDialogFormSchema
      });
      form.reset();
    }, 300);
  };

  return {
    form,
    nameInputRef,
    handleClose,
    isSubmitting: updateUserMutation.isPending
  };
}
