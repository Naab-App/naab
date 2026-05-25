import { useEffect, useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/hooks';
import {
  applyOptimisticCurrentUserPatchToCache,
  applySettingsUpdateToCurrentUserCache
} from '@/lib/convex/optimistics';
import { handleError } from '@/lib/errors';
import {
  type EditNameDialogFormSchema,
  createEditNameFormSchema
} from '@/schemas/pages/_app/settings/edit-name-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAppForm } from '@/hooks/common/app-form';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';

interface EditNameDialogOptions {
  currentName: string;
}

function buildOptimisticNamePatch(value: string) {
  const name = value.trim();
  const parts = name.split(/\s+/).filter((part) => part.length > 0);

  if (parts.length <= 1) {
    return {
      name,
      firstName: name,
      lastName: undefined
    };
  }

  return {
    name,
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts.at(-1)
  };
}

export function useEditNameDialog(options: EditNameDialogOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const dialogOpenState = useDialogOpenState();

  const formSchema = useMemo(() => createEditNameFormSchema(t), [t]);

  const form = useAppForm<EditNameDialogFormSchema>({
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
    if (!resolveAutoFocus(dialogOpenState.isOpen)) {
      return;
    }

    const input = nameInputRef.current;
    if (!input) {
      return;
    }
    if (focusAutoFocusTarget(input)) {
      const valueLength = input.value.length;
      input.setSelectionRange(valueLength, valueLength);
    }
  }, [dialogOpenState.isOpen]);

  const updateUser = useMutation(convexApi.settings.updateCurrentUser);

  const handleClose = dialogOpenState.closeDialog;

  const onSubmit = form.handleSubmit((values) => {
    handleClose();
    const optimisticUpdate = applyOptimisticCurrentUserPatchToCache(
      queryClient,
      buildOptimisticNamePatch(values.name)
    );

    void (async () => {
      try {
        const updated = await updateUser({ name: values.name });
        applySettingsUpdateToCurrentUserCache(queryClient, updated);
      } catch (error) {
        optimisticUpdate.rollback();
        handleError(error);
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
