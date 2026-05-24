import { useCallback, useEffect, useState } from 'react';
import { hooks as allergiesHooks } from '@/lib/convex/data/allergies';
import type { AllergyListItem } from '@/lib/convex/data/allergies/types';
import { handleError } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export type UseDeleteAllergyDialogHook = ReturnType<typeof useDeleteAllergyDialog>;

interface UseDeleteAllergyDialogOptions {
  isPermissionsReady: boolean;
  canDeleteAllergies: boolean;
}

interface DeleteDialogState {
  isOpen: boolean;
  isDeleting: boolean;
  allergy: AllergyListItem | null;
  open: (allergy: AllergyListItem) => void;
  close: () => void;
  confirm: () => void;
}

function toastPermissionDenied(t: ReturnType<typeof useTranslation>['t']) {
  toast.error(t('errors.permissionDenied'));
}

export function useDeleteAllergyDialog(
  options: UseDeleteAllergyDialogOptions
): DeleteDialogState {
  const { t } = useTranslation();
  const deleteAllergyMutation = allergiesHooks.useDeleteAllergy();
  const [deleteTarget, setDeleteTarget] = useState<AllergyListItem | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const closeDeleteDialog = useCallback(() => {
    setIsDeleteOpen(false);
    setTimeout(() => {
      setDeleteTarget(null);
    }, 300);
  }, []);

  const openDeleteDialog = useCallback(
    (allergy: AllergyListItem) => {
      if (
        options.isPermissionsReady &&
        !options.canDeleteAllergies
      ) {
        toastPermissionDenied(t);

        return;
      }

      setDeleteTarget(allergy);
      setIsDeleteOpen(true);
    },
    [options.canDeleteAllergies, options.isPermissionsReady, t]
  );

  useEffect(() => {
    if (
      !options.isPermissionsReady ||
      !isDeleteOpen ||
      options.canDeleteAllergies
    ) {
      return;
    }

    closeDeleteDialog();
    toastPermissionDenied(t);
  }, [
    closeDeleteDialog,
    isDeleteOpen,
    options.canDeleteAllergies,
    options.isPermissionsReady,
    t
  ]);

  const confirmDelete = useCallback(() => {
    if (!deleteTarget) {
      return;
    }

    if (
      options.isPermissionsReady &&
      !options.canDeleteAllergies
    ) {
      toastPermissionDenied(t);

      return;
    }

    const targetId = deleteTarget.id;
    closeDeleteDialog();
    void deleteAllergyMutation
      .mutateAsync(targetId)
      .then(() => {
        toast.success(t('allergies.toast.deleted'));
      })
      .catch((error) => {
        handleError(error, { forceToast: true });
      });
  }, [
    closeDeleteDialog,
    deleteAllergyMutation,
    deleteTarget,
    options.canDeleteAllergies,
    options.isPermissionsReady,
    t
  ]);

  return {
    isOpen: isDeleteOpen,
    isDeleting: deleteAllergyMutation.isPending,
    allergy: deleteTarget,
    open: openDeleteDialog,
    close: closeDeleteDialog,
    confirm: confirmDelete
  };
}
