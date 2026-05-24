import { useCallback, useEffect, useMemo, useState } from 'react';
import { hooks as treatmentsHooks } from '@/lib/convex/data/treatments';
import { handleError } from '@/lib/errors';
import {
  type TreatmentFormInputSchema,
  type TreatmentFormSchema,
  createTreatmentFormSchema
} from '@/schemas/pages/_app/treatments/treatment-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useAppForm } from '@/hooks/common/app-form';
import { useDialogOpenState } from '@/hooks/common/dialog-open-state';
import { usePermissions } from '@/hooks/common/permissions';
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
    scope: treatment.scope,
    isActive: treatment.isActive,
    sortOrder: 0
  };
}

export function useStandaloneTreatmentDialog(): TreatmentsHook['treatmentDialog'] {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const canCreateTreatments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.TREATMENTS_CREATE);
  const canUpdateTreatments =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.TREATMENTS_UPDATE);
  const dialogOpenState = useDialogOpenState();
  const { isOpen, openDialog, closeDialog } = dialogOpenState;
  const [selectedTreatment, setSelectedTreatment] =
    useState<TreatmentRow | null>(null);

  const formSchema = useMemo(() => createTreatmentFormSchema(t), [t]);

  const form = useAppForm<
    TreatmentFormInputSchema,
    unknown,
    TreatmentFormSchema
  >({
    defaultValues: getTreatmentCreateFormDefaults(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createMutation = treatmentsHooks.useCreateTreatment();
  const updateMutation = treatmentsHooks.useUpdateTreatment();

  const openCreateDialog = useCallback(() => {
    if (permissions.isPermissionsReady && !canCreateTreatments) {
      toast.error(t('treatments.toasts.createPermissionDenied'));

      return;
    }

    setSelectedTreatment(null);
    form.reset(getTreatmentCreateFormDefaults());
    openDialog();
  }, [
    canCreateTreatments,
    form,
    openDialog,
    permissions.isPermissionsReady,
    t
  ]);

  const openEditDialog = useCallback(
    (treatment: TreatmentRow) => {
      if (permissions.isPermissionsReady && !canUpdateTreatments) {
        toast.error(t('treatments.toasts.updatePermissionDenied'));

        return;
      }

      setSelectedTreatment(treatment);
      form.reset(getFormValuesFromTreatment(treatment));
      openDialog();
    },
    [canUpdateTreatments, form, openDialog, permissions.isPermissionsReady, t]
  );

  const isSubmitting = false;

  useEffect(() => {
    if (!isOpen || !permissions.isPermissionsReady) {
      return;
    }

    if (selectedTreatment === null && !canCreateTreatments) {
      closeDialog();
      toast.error(t('treatments.toasts.createPermissionRevoked'));

      return;
    }

    if (selectedTreatment !== null && !canUpdateTreatments) {
      closeDialog();
      toast.error(t('treatments.toasts.updatePermissionRevoked'));
    }
  }, [
    canCreateTreatments,
    canUpdateTreatments,
    closeDialog,
    isOpen,
    permissions.isPermissionsReady,
    selectedTreatment,
    t
  ]);

  const onSubmit = form.handleSubmit((values) => {
    const payload = {
      name: values.name.trim(),
      price: values.price ?? 0,
      color: values.color.toUpperCase(),
      scope: values.scope,
      isActive: selectedTreatment ? values.isActive : true
    };

    closeDialog();

    if (selectedTreatment) {
      updateMutation.mutate(
        {
          treatmentId: selectedTreatment.id,
          body: payload
        },
        {
          onSuccess: () => {
            toast.success(t('treatments.toasts.updateSuccess'));
          },
          onError: (error) => handleError(error, { forceToast: true })
        }
      );

      return;
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        toast.success(t('treatments.toasts.createSuccess'));
      },
      onError: (error) => handleError(error, { forceToast: true })
    });
  });

  return {
    isOpen,
    isEditMode: selectedTreatment !== null,
    isSubmitting,
    canCreateTreatments,
    canUpdateTreatments,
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
