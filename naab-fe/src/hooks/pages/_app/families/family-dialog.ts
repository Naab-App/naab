import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { hooks as familiesHooks } from '@/lib/convex/data/families';
import type { FamilyListItem } from '@/lib/convex/data/families/types';
import { handleError } from '@/lib/errors';
import {
  type FamilyFormSchema,
  createFamilyFormSchema
} from '@/schemas/pages/_app/families/family-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export type UseFamilyDialogHook = ReturnType<typeof useFamilyDialog>;

interface UseFamilyDialogOptions {
  isPermissionsReady: boolean;
  canCreateFamilies: boolean;
  canUpdateFamilies: boolean;
}

function getInitialFormValues(): FamilyFormSchema {
  return { name: '' };
}

function getFormValuesFromFamily(family: FamilyListItem): FamilyFormSchema {
  return { name: family.name };
}

export function useFamilyDialog(options: UseFamilyDialogOptions) {
  const { t } = useTranslation();
  const createFamilyMutation = familiesHooks.useCreateFamily();
  const updateFamilyMutation = familiesHooks.useUpdateFamily();
  const permissionCloseToastShownRef = useRef(false);

  const [isOpen, setIsOpen] = useState(false);
  const [selectedFamily, setSelectedFamily] = useState<FamilyListItem | null>(
    null
  );

  const isEditMode = selectedFamily !== null;
  const hasRequiredPermission = isEditMode
    ? options.canUpdateFamilies
    : options.canCreateFamilies;

  const formSchema = useMemo(() => createFamilyFormSchema(t), [t]);

  const form = useAppForm<FamilyFormSchema>({
    defaultValues: getInitialFormValues(),
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const closeDialog = useCallback(() => {
    setIsOpen(false);
    setTimeout(() => {
      setSelectedFamily(null);
    }, 300);
  }, []);

  const openCreateDialog = useCallback(() => {
    if (!options.canCreateFamilies) {
      return;
    }
    setSelectedFamily(null);
    form.reset(getInitialFormValues());
    setIsOpen(true);
  }, [form, options.canCreateFamilies]);

  const openEditDialog = useCallback(
    (family: FamilyListItem) => {
      if (!options.canUpdateFamilies) {
        return;
      }
      setSelectedFamily(family);
      form.reset(getFormValuesFromFamily(family));
      setIsOpen(true);
    },
    [form, options.canUpdateFamilies]
  );

  const onSubmit = form.handleSubmit((values) => {
    const payload = { name: values.name.trim() };
    const family = selectedFamily;

    closeDialog();

    if (family) {
      updateFamilyMutation.mutate(
        {
          familyId: family.id,
          body: { name: payload.name }
        },
        {
          onSuccess: () => {
            toast.success(t('families.toast.updated'));
          },
          onError: (error) => handleError(error, { forceToast: true })
        }
      );

      return;
    }

    createFamilyMutation.mutate(
      { name: payload.name },
      {
        onSuccess: () => {
          toast.success(t('families.toast.created'));
        },
        onError: (error) => handleError(error, { forceToast: true })
      }
    );
  });

  useEffect(() => {
    if (!isOpen) {
      permissionCloseToastShownRef.current = false;

      return;
    }
    if (!options.isPermissionsReady) {
      return;
    }
    if (hasRequiredPermission) {
      permissionCloseToastShownRef.current = false;

      return;
    }
    closeDialog();
    if (!permissionCloseToastShownRef.current) {
      permissionCloseToastShownRef.current = true;
      toast.error(t('families.dialog.permissionLostToast'));
    }
  }, [
    closeDialog,
    hasRequiredPermission,
    isOpen,
    options.isPermissionsReady,
    t
  ]);

  return {
    isOpen,
    isEditMode,
    selectedFamily,
    form,
    openCreateDialog,
    openEditDialog,
    closeDialog,
    onSubmit
  };
}
