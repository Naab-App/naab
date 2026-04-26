import { useCallback, useMemo, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/convex-react-bindings';
import { handleConvexError } from '@/lib/convex/errors';
import {
  type TreatmentFormInputSchema,
  type TreatmentFormSchema,
  createTreatmentFormSchema
} from '@/schemas/pages/_app/treatments/treatment-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type {
  TreatmentRow,
  TreatmentsHook
} from '@/hooks/pages/_app/treatments';
import { parseNumeric } from '@/utils/common/currency';
import { getTreatmentCreateFormDefaults } from '@/utils/pages/_app/treatments/treatment-create-defaults';

function getFormValuesFromTreatment(
  treatment: TreatmentRow
): TreatmentFormSchema {
  return {
    name: treatment.name,
    price: parseNumeric(treatment.price),
    color: treatment.color,
    isActive: treatment.isActive,
    sortOrder: 0
  };
}

export function useStandaloneTreatmentDialog(): TreatmentsHook['treatmentDialog'] {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTreatment, setSelectedTreatment] =
    useState<TreatmentRow | null>(null);

  const formSchema = useMemo(() => createTreatmentFormSchema(t), [t]);

  const form = useForm<TreatmentFormInputSchema, unknown, TreatmentFormSchema>({
    defaultValues: getTreatmentCreateFormDefaults(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createMutation = useMutation(convexApi.treatments.create);
  const updateMutation = useMutation(convexApi.treatments.update);

  const openCreateDialog = useCallback(() => {
    setSelectedTreatment(null);
    form.reset(getTreatmentCreateFormDefaults());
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

  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = form.handleSubmit(async (values) => {
    const payload = {
      name: values.name.trim(),
      price: values.price ?? 0,
      color: values.color.toUpperCase(),
      isActive: selectedTreatment ? values.isActive : true
    };

    setIsSubmitting(true);
    try {
      if (selectedTreatment) {
        await updateMutation({
          treatmentId: selectedTreatment.id,
          ...payload
        });
        toast.success(t('treatments.toasts.updateSuccess'));
      } else {
        await createMutation(payload);
        toast.success(t('treatments.toasts.createSuccess'));
      }
      closeDialog();
    } catch (error) {
      handleConvexError(error, { form });
    } finally {
      setIsSubmitting(false);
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

export type StandaloneTreatmentDialogHook = ReturnType<
  typeof useStandaloneTreatmentDialog
>;
