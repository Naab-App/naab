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
import type {
  TreatmentRow,
  TreatmentsHook
} from '@/hooks/pages/_app/treatments';
import { handleFormApiError } from '@/utils/common/handle-api-error';
import { getAddTreatmentCreateFormDefaults } from '@/utils/pages/_app/treatments/add-treatment-create-defaults';

function getFormValuesFromTreatment(
  treatment: TreatmentRow
): AddTreatmentDialogFormSchema {
  return {
    name: treatment.name,
    price: treatment.price,
    color: treatment.color,
    isActive: treatment.isActive,
    sortOrder: 0
  };
}

export function useStandaloneAddTreatmentDialog(): TreatmentsHook['addTreatmentDialog'] {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTreatment, setSelectedTreatment] =
    useState<TreatmentRow | null>(null);

  const formSchema = useMemo(() => createAddTreatmentFormSchema(t), [t]);

  const form = useForm<
    AddTreatmentDialogFormInputSchema,
    unknown,
    AddTreatmentDialogFormSchema
  >({
    defaultValues: getAddTreatmentCreateFormDefaults(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createMutation = api.treatments.hooks.useCreateTreatment();
  const updateMutation = api.treatments.hooks.useUpdateTreatment();

  const openCreateDialog = useCallback(() => {
    setSelectedTreatment(null);
    form.reset(getAddTreatmentCreateFormDefaults());
    setIsOpen(true);
  }, [form]);

  const openEditDialog = useCallback(
    (treatment: TreatmentRow) => {
      setSelectedTreatment(treatment);
      form.reset(getFormValuesFromTreatment(treatment));
      setIsOpen(true);
    },
    [form]
  );

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      name: values.name.trim(),
      price: values.price ?? 0,
      color: values.color.toUpperCase(),
      isActive: selectedTreatment ? values.isActive : true
    };

    try {
      if (selectedTreatment) {
        await updateMutation.mutateAsync({
          treatmentId: selectedTreatment.id,
          body: payload
        });
        toast.success(t('treatments.toasts.updateSuccess'));
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(t('treatments.toasts.createSuccess'));
      }
      closeDialog();
    } catch (error) {
      handleFormApiError(error, form, { name: 'name' as never });
    }
  });

  return {
    isOpen,
    isEditMode: selectedTreatment !== null,
    isSubmitting,
    selectedTreatment,
    form,
    openCreateDialog,
    openEditDialog,
    closeDialog,
    onSubmit
  };
}
