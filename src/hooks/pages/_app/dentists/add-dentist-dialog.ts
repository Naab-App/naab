import { useState } from 'react';

import {
  type AddDentistDialogFormSchema,
  formSchema
} from '@/schemas/pages/_app/dentists/add-dentist-dialog';
import { handleApiError } from '@/utils/common/handle-api-error';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

interface UseAddDentistDialogParams {
  onCreate?: (values: AddDentistDialogFormSchema) => Promise<void> | void;
}

export type UseAddDentistDialogHook = ReturnType<typeof useAddDentistDialog>;

export function useAddDentistDialog(params: UseAddDentistDialogParams = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AddDentistDialogFormSchema>({
    defaultValues: {
      name: '',
      phone: ''
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const openDialog = () => setIsOpen(true);

  const closeDialog = () => {
    setIsOpen(false);
    form.reset();
  };

  const onSubmit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);

    try {
      await params.onCreate?.(values);
      setIsOpen(false);
      form.reset();
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSubmitting(false);
    }
  });

  return {
    isOpen,
    openDialog,
    closeDialog,
    form,
    onSubmit,
    isSubmitting
  };
}
