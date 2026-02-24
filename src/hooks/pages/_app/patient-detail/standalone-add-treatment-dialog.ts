import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import {
  type AddTreatmentDialogFormInputSchema,
  type AddTreatmentDialogFormSchema,
  createAddTreatmentFormSchema
} from '@/schemas/pages/_app/treatments/add-treatment-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  getApiErrorMessage,
  handleApiError
} from '@/utils/common/handle-api-error';

const FORM_DEFAULTS: AddTreatmentDialogFormInputSchema = {
  name: '',
  price: undefined,
  color: '#3B82F6',
  isActive: true,
  sortOrder: 0
};

export function useStandaloneAddTreatmentDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const formSchema = useMemo(() => createAddTreatmentFormSchema(t), [t]);

  const form = useForm<
    AddTreatmentDialogFormInputSchema,
    unknown,
    AddTreatmentDialogFormSchema
  >({
    defaultValues: FORM_DEFAULTS,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createMutation = api.treatments.hooks.useCreateTreatment({
    onError: (error) => toast.error(getApiErrorMessage(error))
  });

  const openCreateDialog = useCallback(() => {
    form.reset(FORM_DEFAULTS);
    setIsOpen(true);
  }, [form]);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const onSubmit = form.handleSubmit((values) => {
    closeDialog();
    createMutation.mutate(
      {
        name: values.name.trim(),
        price: values.price ?? 0,
        color: values.color.toUpperCase(),
        isActive: true
      },
      {
        onSuccess: () => toast.success(t('treatments.toasts.createSuccess')),
        onError: (error) => handleApiError(error)
      }
    );
  });

  return {
    isOpen,
    isEditMode: false as const,
    isSubmitting: createMutation.isPending,
    selectedTreatment: null,
    form,
    openCreateDialog,
    openEditDialog: openCreateDialog,
    closeDialog,
    onSubmit
  };
}
