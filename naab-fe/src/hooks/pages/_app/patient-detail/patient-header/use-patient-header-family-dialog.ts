import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface UsePatientHeaderFamilyDialogOptions {
  canManageFamily: boolean;
  isPermissionsReady: boolean;
}

export function usePatientHeaderFamilyDialog(
  options: UsePatientHeaderFamilyDialogOptions
) {
  const { t } = useTranslation();
  const [isAddToFamilyOpen, setIsAddToFamilyOpen] = useState(false);
  const manageFamilyPermissionToastShownRef = useRef(false);

  const openAddToFamilyDialog = useCallback(
    () => setIsAddToFamilyOpen(true),
    []
  );
  const closeAddToFamilyDialog = useCallback(
    () => setIsAddToFamilyOpen(false),
    []
  );

  useEffect(() => {
    if (!isAddToFamilyOpen) {
      manageFamilyPermissionToastShownRef.current = false;

      return;
    }
    if (!options.isPermissionsReady) {
      return;
    }
    if (options.canManageFamily) {
      manageFamilyPermissionToastShownRef.current = false;

      return;
    }
    closeAddToFamilyDialog();
    if (!manageFamilyPermissionToastShownRef.current) {
      manageFamilyPermissionToastShownRef.current = true;
      toast.error(t('families.dialog.permissionLostToast'));
    }
  }, [
    closeAddToFamilyDialog,
    isAddToFamilyOpen,
    options.canManageFamily,
    options.isPermissionsReady,
    t
  ]);

  return {
    isAddToFamilyOpen,
    openAddToFamilyDialog,
    closeAddToFamilyDialog
  };
}
