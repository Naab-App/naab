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
import { handleFormApiError } from '@/utils/common/handle-api-error';

const FORM_DEFAULTS: AddTreatmentDialogFormInputSchema = {
  name: '',
  price: '',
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

  const createMutation = api.treatments.hooks.useCreateTreatment();

  const openCreateDialog = useCallback(() => {
    form.reset(FORM_DEFAULTS);
    setIsOpen(true);
  }, [form]);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await createMutation.mutateAsync({
        name: values.name.trim(),
        price: values.price ?? 0,
        color: values.color.toUpperCase(),
        isActive: true
      });
      toast.success(t('treatments.toasts.createSuccess'));
      closeDialog();
    } catch (error) {
      handleFormApiError(error, form, { name: 'name' as never });
    }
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
