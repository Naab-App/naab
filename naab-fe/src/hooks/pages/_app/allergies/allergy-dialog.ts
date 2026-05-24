import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hooks as allergiesHooks } from '@/lib/convex/data/allergies';
import type { AllergyListItem } from '@/lib/convex/data/allergies/types';
import { handleError } from '@/lib/errors';
import {
  type AllergyFormSchema,
  createAllergyFormSchema
} from '@/schemas/pages/_app/allergies/allergy-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { ERROR_CODES } from '@naab/shared/errors';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { getTrimmedName } from '@/utils/common/trimmed-string';
import {
  buildAllergyUpdateBody,
  getAllergyFormChanges,
  type AllergyFormPayload
} from '@/hooks/pages/_app/allergies/allergy-update';

export type UseAllergyDialogHook = ReturnType<typeof useAllergyDialog>;

interface UseAllergyDialogOptions {
  isPermissionsReady: boolean;
  canCreateAllergies: boolean;
  canUpdateAllergies: boolean;
  allergies: AllergyListItem[];
}

interface AllergyDialogState {
  isOpen: boolean;
  isEditMode: boolean;
  isSubmitting: boolean;
  selectedAllergy: AllergyListItem | null;
  form: ReturnType<typeof useAppForm<AllergyFormSchema>>;
  openCreateDialog: () => void;
  openEditDialog: (allergy: AllergyListItem) => void;
  closeDialog: () => void;
  onSubmit: () => void;
}

function getInitialFormValues(): AllergyFormSchema {
  return {
    name: '',
    dangerLevel: 'normal',
    description: ''
  };
}

function getFormValuesFromAllergy(allergy: AllergyListItem): AllergyFormSchema {
  return {
    name: allergy.name,
    dangerLevel: allergy.dangerLevel,
    description: allergy.description ?? ''
  };
}

function toAllergyFormPayload(values: AllergyFormSchema): AllergyFormPayload {
  return {
    name: values.name.trim(),
    dangerLevel: values.dangerLevel,
    description: getTrimmedName(values.description)
  };
}

function toastPermissionDenied(t: ReturnType<typeof useTranslation>['t']) {
  toast.error(t('errors.permissionDenied'));
}

export function useAllergyDialog(
  options: UseAllergyDialogOptions
): AllergyDialogState {
  const { t } = useTranslation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedAllergy, setSelectedAllergy] = useState<AllergyListItem | null>(
    null
  );
  const allergyDuplicateContextRef = useRef<{
    existing: { id: string; name: string }[];
    editingId: string | null;
  }>({ existing: [], editingId: null });

  allergyDuplicateContextRef.current = {
    existing: options.allergies.map((allergy) => ({
      id: allergy.id,
      name: allergy.name
    })),
    editingId: selectedAllergy?.id ?? null
  };

  const formSchema = useMemo(
    () => createAllergyFormSchema(t, () => allergyDuplicateContextRef.current),
    [t]
  );

  const form = useAppForm<AllergyFormSchema>({
    defaultValues: getInitialFormValues(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const createAllergyMutation = allergiesHooks.useCreateAllergy();
  const updateAllergyMutation = allergiesHooks.useUpdateAllergy();
  const isSavingAllergy =
    createAllergyMutation.isPending || updateAllergyMutation.isPending;

  const closeDialog = useCallback(() => {
    setIsDialogOpen(false);
  }, []);

  const openCreateDialog = useCallback(() => {
    if (options.isPermissionsReady && !options.canCreateAllergies) {
      toastPermissionDenied(t);

      return;
    }

    setSelectedAllergy(null);
    form.reset(getInitialFormValues());
    setIsDialogOpen(true);
  }, [form, options.canCreateAllergies, options.isPermissionsReady, t]);

  const openEditDialog = useCallback(
    (allergy: AllergyListItem) => {
      if (options.isPermissionsReady && !options.canUpdateAllergies) {
        toastPermissionDenied(t);

        return;
      }

      setSelectedAllergy(allergy);
      form.reset(getFormValuesFromAllergy(allergy));
      setIsDialogOpen(true);
    },
    [form, options.canUpdateAllergies, options.isPermissionsReady, t]
  );

  useEffect(() => {
    if (!options.isPermissionsReady || !isDialogOpen) {
      return;
    }

    const canUseCurrentAllergyDialog = selectedAllergy
      ? options.canUpdateAllergies
      : options.canCreateAllergies;
    if (canUseCurrentAllergyDialog) {
      return;
    }

    closeDialog();
    toastPermissionDenied(t);
  }, [
    closeDialog,
    isDialogOpen,
    options.canCreateAllergies,
    options.canUpdateAllergies,
    options.isPermissionsReady,
    selectedAllergy,
    t
  ]);

  const onSubmit = form.handleSubmit(async (values) => {
    if (options.isPermissionsReady) {
      const canSubmit = selectedAllergy
        ? options.canUpdateAllergies
        : options.canCreateAllergies;
      if (!canSubmit) {
        toastPermissionDenied(t);

        return;
      }
    }

    const payload = toAllergyFormPayload(values);

    try {
      if (selectedAllergy) {
        const { nameChanged, hasChanges } = getAllergyFormChanges(
          selectedAllergy,
          payload
        );

        if (!hasChanges) {
          closeDialog();

          return;
        }

        const updateBody = buildAllergyUpdateBody(payload, nameChanged);

        if (!nameChanged) {
          closeDialog();
          toast.success(t('allergies.toast.updated'));
          void updateAllergyMutation
            .mutateAsync({
              allergyId: selectedAllergy.id,
              body: updateBody
            })
            .catch((error) => {
              handleError(error, { forceToast: true });
            });

          return;
        }

        await updateAllergyMutation.mutateAsync({
          allergyId: selectedAllergy.id,
          body: updateBody
        });
        toast.success(t('allergies.toast.updated'));
      } else {
        await createAllergyMutation.mutateAsync(payload);
        toast.success(t('allergies.toast.created'));
      }

      closeDialog();
    } catch (error) {
      handleError(error, {
        form,
        fieldOverrides: {
          [ERROR_CODES.ALLERGY_ALREADY_ASSIGNED]: 'name'
        }
      });
    }
  });

  return {
    isOpen: isDialogOpen,
    isEditMode: selectedAllergy !== null,
    isSubmitting: isSavingAllergy,
    selectedAllergy,
    form,
    openCreateDialog,
    openEditDialog,
    closeDialog,
    onSubmit
  };
}
