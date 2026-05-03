import { useEffect, useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/hooks';
import { handleAppError } from '@/lib/errors';
import {
  type EditNameDialogFormSchema,
  createEditNameFormSchema
} from '@/schemas/pages/_app/settings/edit-name-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import {
  optimisticallyUpdateCurrentUserName,
  restoreCurrentUserNameCache
} from '@/hooks/pages/_app/settings/edit-name-dialog-cache';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface EditNameDialogOptions {
  currentName: string;
}

export function useEditNameDialog(options: EditNameDialogOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const dialogOpenState = useDialogOpenState();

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
    if (dialogOpenState.isOpen) {
      form.reset({ name: options.currentName });
    }
  }, [dialogOpenState.isOpen, options.currentName, form]);

  useEffect(() => {
    if (!dialogOpenState.isOpen || !canAutoFocus()) {
      return;
    }

    const input = nameInputRef.current;
    if (!input) {
      return;
    }
    const valueLength = input.value.length;
    input.focus();
    input.setSelectionRange(valueLength, valueLength);
  }, [dialogOpenState.isOpen]);

  const updateUser = useMutation(convexApi.settings.updateCurrentUser);

  const handleClose = dialogOpenState.closeDialog;

  const onSubmit = form.handleSubmit((values) => {
    handleClose();
    const previousCurrentUser = optimisticallyUpdateCurrentUserName(
      queryClient,
      values.name
    );
    void (async () => {
      try {
        await updateUser({ name: values.name });
        dialogOpenState.closeDialog();
      } catch (error) {
        restoreCurrentUserNameCache(queryClient, previousCurrentUser);
        handleAppError(error);
      }
    })();
  });

  return {
    ...dialogOpenState,
    form,
    nameInputRef,
    onSubmit,
    handleClose
  };
}
