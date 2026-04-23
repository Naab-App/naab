import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/convex-react-bindings';
import {
  type EditNameDialogFormSchema,
  createEditNameFormSchema
} from '@/schemas/pages/_app/settings/edit-name-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { handleApiError } from '@/utils/common/handle-api-error';

interface EditNameDialogOptions {
  currentName: string;
}

export function useEditNameDialog(options: EditNameDialogOptions) {
  const { t } = useTranslation();
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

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
    if (isOpen) {
      form.reset({ name: options.currentName });
    }
  }, [isOpen, options.currentName, form]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (!canAutoFocus()) {
      return;
    }

    const input = nameInputRef.current;
    if (!input) {
      return;
    }
    const valueLength = input.value.length;
    input.focus();
    input.setSelectionRange(valueLength, valueLength);
  }, [isOpen]);

  const openDialog = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const updateUser = useMutation(convexApi.settings.updateCurrentUser);

  const handleClose = closeDialog;

  const onSubmit = form.handleSubmit((values) => {
    handleClose();
    void (async () => {
      try {
        await updateUser({ name: values.name });
        closeDialog();
      } catch (error) {
        handleApiError(error);
      }
    })();
  });

  return {
    isOpen,
    form,
    nameInputRef,
    openDialog,
    closeDialog,
    onSubmit,
    handleClose
  };
}
