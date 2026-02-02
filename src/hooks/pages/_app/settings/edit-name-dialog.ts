import { useEffect, useMemo, useRef } from 'react';

import { api } from '@/api';
import {
  type EditNameDialogFormSchema,
  createEditNameFormSchema
} from '@/schemas/pages/_app/settings/edit-name-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useBreakpoint } from '@/hooks/common';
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
  }, [options.isOpen, options.currentName, shouldAutoFocus]);

  const updateUserMutation = api.users.hooks.useUpdateUser({
    onSuccess: () => {
      options.onClose();
    }
  });

  const handleClose = () => {
    options.onClose();
    setTimeout(() => form.reset({ name: options.currentName }), 300);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await updateUserMutation.mutateAsync({
        name: values.name
      });
    } catch (error) {
      handleFormApiError(error, form);
    }
  });

  return {
    form,
    nameInputRef,
    onSubmit,
    handleClose,
    isSubmitting: updateUserMutation.isPending
  };
}
